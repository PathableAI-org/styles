/**
 * The release gate. `publish` runs the accessibility claims check on the
 * commit being released, refuses to publish unless its report is complete and
 * clean, and only then runs `changeset publish`. `attach` uploads that report
 * to the `@pathableai/styles` GitHub release and checks the entry point's link
 * resolves to it. Every effect (commands, paths, environment) is injectable, so
 * the tests need no pnpm, gh or browser.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  REPORT_ASSET_NAME,
  isStaticPublic,
  readPages,
  releaseLinks,
} from '@pathableai/component-pages'

const root = join(import.meta.dirname, '..')

/** Where the release's claim check writes its report. */
export const RELEASE_REPORT_PATH = join(
  root,
  'harness/.cache/release',
  REPORT_ASSET_NAME,
)

const PASSING = new Set(['pass', 'not-applicable'])

/** Runs a command, passing its output through and returning `{ status, stdout }`. */
export function runCommand(command, args, { env } = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: env ?? process.env,
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'inherit'],
  })
  process.stdout.write(result.stdout ?? '')
  return { status: result.status ?? 1, stdout: result.stdout ?? '' }
}

/**
 * The slugs of the component pages that are static and public in styles, read from `componentsDir` (a scratch
 * copy in tests) or, when none is given, from the component pages workspace.
 */
export function staticSlugs(componentsDir) {
  return readPages(componentsDir)
    .filter((page) => isStaticPublic(page, 'styles'))
    .map((page) => page.slug)
}

/** The reasons the release must not publish; empty when the evidence is good. */
export function reportProblems({ exitCode, reportPath, slugs }) {
  const problems = []
  if (exitCode !== 0) {
    problems.push(`the claims check exited with status ${exitCode}`)
  }
  if (!existsSync(reportPath)) {
    problems.push(`the claims check wrote no report at ${reportPath}`)
    return problems
  }
  let report
  try {
    report = JSON.parse(readFileSync(reportPath, 'utf8'))
  } catch {
    problems.push(`the report at ${reportPath} is not valid JSON`)
    return problems
  }
  const results = report?.results
  if (!Array.isArray(results) || results.length === 0) {
    problems.push('the report has no results')
    return problems
  }
  for (const key of ['declarationErrors', 'removed']) {
    if (!Array.isArray(report[key]) || report[key].length > 0) {
      problems.push(`the report lists ${key}, or lacks the list`)
    }
  }
  for (const row of results) {
    if (!PASSING.has(row?.result)) {
      problems.push(
        `result "${row?.result}" for ${row?.component}/${row?.fixture} (${row?.family}, ${row?.condition})`,
      )
    }
  }
  const components = new Set(results.map((row) => row?.component))
  for (const slug of slugs) {
    if (!components.has(slug)) {
      problems.push(`static component "${slug}" is missing from the results`)
    }
  }
  for (const slug of components) {
    const rows = results.filter((row) => row?.component === slug)
    if (
      rows.some((row) => row.result === 'not-enrolled') &&
      rows.some((row) => row.result !== 'not-enrolled')
    ) {
      problems.push(`component "${slug}" is both not enrolled and checked`)
    }
  }
  return problems
}

/** Runs the claims check and returns the reasons its report is not good. */
function gateProblems({ run, reportPath, componentsDir, env }) {
  rmSync(reportPath, { force: true })
  const check = run(
    'pnpm',
    ['--filter', '@pathableai/harness', 'check:claims'],
    {
      env: { ...env, FIXTURES_CLAIMS_REPORT: reportPath },
    },
  )
  return reportProblems({
    exitCode: check.status,
    reportPath,
    slugs: staticSlugs(componentsDir),
  })
}

/**
 * Runs the claims check, validates its report, then publishes. Returns the
 * exit code; publishes nothing unless the evidence is good.
 */
export function publish({
  run = runCommand,
  reportPath = RELEASE_REPORT_PATH,
  componentsDir,
  env = process.env,
  stderr = (text) => process.stderr.write(text),
} = {}) {
  const problems = gateProblems({ run, reportPath, componentsDir, env })
  if (problems.length > 0) {
    stderr(
      `Release refused: no package was published.\n${problems.map((problem) => `- ${problem}\n`).join('')}`,
    )
    return 1
  }
  return run('pnpm', ['exec', 'changeset', 'publish'], { env }).status
}

const ATTEMPTS = 3
const realSleep = (seconds) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000)

/** One upload and download-URL check; returns an error message or undefined. */
function attachOnce({ run, env, tag, reportUrl, reportPath }) {
  const upload = run(
    'gh',
    ['release', 'upload', tag, reportPath, '--clobber'],
    { env },
  )
  if (upload.status !== 0) {
    return `Uploading the report to ${tag} failed`
  }
  const release = run(
    'gh',
    [
      'api',
      `repos/PathableAI-org/styles/releases/tags/${encodeURIComponent(tag)}`,
    ],
    { env },
  )
  let actual
  try {
    actual = JSON.parse(release.stdout).assets?.find(
      (asset) => asset.name === REPORT_ASSET_NAME,
    )?.browser_download_url
  } catch {
    actual = undefined
  }
  if (
    release.status !== 0 ||
    actual === undefined ||
    decodeURIComponent(actual) !== decodeURIComponent(reportUrl)
  ) {
    return `The report's download URL is ${actual ?? 'missing'}, not ${reportUrl}, the URL the entry point links to`
  }
  return undefined
}

/** Attaches the report to one styles version's release, retrying on failure. */
function attachVersion({
  version,
  run,
  reportPath,
  env,
  stdout,
  stderr,
  sleep,
}) {
  const { tag, reportUrl } = releaseLinks(version)
  if (!existsSync(reportPath)) {
    stderr(`No report at ${reportPath} to attach to ${tag}\n`)
    return 1
  }
  let failure
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    failure = attachOnce({ run, env, tag, reportUrl, reportPath })
    if (failure === undefined) {
      stdout(`Attached the accessibility report to ${tag}.\n`)
      return 0
    }
    stderr(`${failure} (attempt ${attempt} of ${ATTEMPTS})\n`)
    if (attempt < ATTEMPTS) sleep(10 * attempt)
  }
  stderr(
    `The report was not attached to ${tag}. Repair it by running the Release workflow by hand (workflow_dispatch) with version ${version}.\n`,
  )
  return 1
}

/** Uploads the report to the styles release and checks the entry point's link. */
export function attach({
  run = runCommand,
  reportPath = RELEASE_REPORT_PATH,
  env = process.env,
  stdout = (text) => process.stdout.write(text),
  stderr = (text) => process.stderr.write(text),
  sleep = realSleep,
} = {}) {
  let packages
  try {
    packages = JSON.parse(env.PUBLISHED_PACKAGES || '[]')
  } catch {
    stderr('PUBLISHED_PACKAGES is not valid JSON\n')
    return 1
  }
  const styles = packages.find((item) => item.name === '@pathableai/styles')
  if (!styles) {
    stdout('@pathableai/styles was not published; nothing to attach.\n')
    return 0
  }
  return attachVersion({
    version: styles.version,
    run,
    reportPath,
    env,
    stdout,
    stderr,
    sleep,
  })
}

const SEMVER = /^\d+\.\d+\.\d+$/u

/**
 * Re-attaches the report for an already published styles version
 * (`STYLES_VERSION`). Runs the same claims gate as `publish`, never publishes.
 */
export function reattach({
  run = runCommand,
  reportPath = RELEASE_REPORT_PATH,
  componentsDir,
  env = process.env,
  stdout = (text) => process.stdout.write(text),
  stderr = (text) => process.stderr.write(text),
  sleep = realSleep,
  stylesPackagePath = createRequire(import.meta.url).resolve(
    '@pathableai/styles/package.json',
  ),
} = {}) {
  const version = env.STYLES_VERSION ?? ''
  if (!SEMVER.test(version)) {
    stderr(`STYLES_VERSION "${version}" is not a plain semver version\n`)
    return 1
  }
  const checkedOut = JSON.parse(readFileSync(stylesPackagePath, 'utf8')).version
  if (checkedOut !== version) {
    stderr(
      `STYLES_VERSION ${version} differs from the checked-out @pathableai/styles ${checkedOut}\n`,
    )
    return 1
  }
  const problems = gateProblems({ run, reportPath, componentsDir, env })
  if (problems.length > 0) {
    stderr(
      `Reattach refused: nothing was attached.\n${problems.map((problem) => `- ${problem}\n`).join('')}`,
    )
    return 1
  }
  return attachVersion({
    version,
    run,
    reportPath,
    env,
    stdout,
    stderr,
    sleep,
  })
}

const COMMANDS = { publish, attach, reattach }

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const command = COMMANDS[process.argv[2]]
  if (!command) {
    process.stderr.write(
      'usage: node scripts/release.mjs publish|attach|reattach\n',
    )
    process.exit(2)
  }
  process.exit(command())
}
