/**
 * Helpers the claims runner tests share: scratch component pages and fixtures
 * written to a temporary folder, and the real command run against it. Not a
 * test file.
 */

import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { after } from 'node:test'

import { stringify } from 'yaml'

import { FAMILIES } from '@pathableai/component-pages'

const SCRIPT = join(import.meta.dirname, 'claims.mjs')
const SHARDED = join(import.meta.dirname, 'claims-sharded.mjs')

/** A family map: the claimed ones, every other family not applicable. */
export function families(claims) {
  const map = {}
  for (const { id } of FAMILIES) {
    map[id] = claims[id] ?? { 'not-applicable': 'The probe does not claim it.' }
  }
  return map
}

/**
 * A component page whose public styles implementation has the given
 * behaviour (`static` or `interactive`), with a declaration unless it is null.
 */
export function pageMarkdown(slug, declaration, behaviour = 'static') {
  const data = {
    name: slug,
    slug,
    kind: 'component',
    implementations: { styles: { behaviour, visibility: 'public' } },
  }
  if (declaration) data.accessibility = declaration
  return `---\n${stringify(data)}---\n\n# ${slug}\n`
}

/**
 * A scratch repository folder with `components/pages/` and `fx/` (the fixtures).
 * `probes` maps a slug to `{ fixtures, claims, states, regions, kind }`
 * (`kind` is the styles behaviour: static unless it is `interactive`); `claims`
 * maps a family to its entry. Reflow, which cannot be not applicable,
 * defaults to every fixture.
 */
export function scratchOf(probes) {
  const scratch = mkdtempSync(join(tmpdir(), 'claims-test-'))
  after(() => rmSync(scratch, { recursive: true, force: true }))
  for (const [slug, probe] of Object.entries(probes)) {
    for (const [name, html] of Object.entries(probe.fixtures)) {
      mkdirSync(join(scratch, 'fx', slug), { recursive: true })
      writeFileSync(join(scratch, 'fx', slug, `${name}.html`), `${html}\n`)
    }
    mkdirSync(join(scratch, 'components', 'pages'), { recursive: true })
    const declaration = probe.claims
      ? {
          ...(probe.states ? { states: probe.states } : {}),
          ...(probe.regions ? { regions: probe.regions } : {}),
          ...(probe['field-boundary']
            ? { 'field-boundary': probe['field-boundary'] }
            : {}),
          families: families({
            reflow: { cases: Object.keys(probe.fixtures) },
            ...probe.claims,
          }),
        }
      : null
    writeFileSync(
      join(scratch, 'components', 'pages', `${slug}.md`),
      pageMarkdown(slug, declaration, probe.kind),
    )
  }
  return scratch
}

/** The parsed JSON report at a path, or null when none was written. */
export function readReport(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

/** Runs one of the claims commands against a scratch folder. */
function runScript(script, scratch, args, env) {
  const report = join(scratch, 'report.json')
  const result = spawnSync(
    process.execPath,
    [script, ...args, '--fixtures', join(scratch, 'fx')],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: '',
        CLAIMS_COMPONENTS_ROOT: join(scratch, 'components', 'pages'),
        FIXTURES_CLAIMS_REPORT: report,
        ...env,
      },
    },
  )
  return { ...result, report: readReport(report) }
}

/** Runs the real command against a scratch folder. */
export function runClaims(scratch, args = [], env = {}) {
  return runScript(SCRIPT, scratch, args, env)
}

/** Runs the real sharded command against a scratch folder. */
export function runSharded(scratch, args = [], env = {}) {
  return runScript(SHARDED, scratch, args, env)
}

/** A family entry claiming the named cases. */
export const cases = (...names) => ({ cases: names })

/** The result rows of a run matching every given field. */
export function rowsOf(run, match) {
  return run.report.results.filter((row) =>
    Object.entries(match).every(([key, value]) => row[key] === value),
  )
}
