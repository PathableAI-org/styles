/**
 * The plan of the Mutation testing workflow: one of skip, the touched units or
 * every unit, with its reason and, for each unit, whether a base run is needed.
 * Prints the plan as JSON and, under GitHub Actions, writes `mode`, `reason`,
 * `merge_base` and `units` to GITHUB_OUTPUT.
 *
 *   node scripts/mutation/plan.mjs --event <name> [--base <sha>] [--head <sha>]
 *
 * `--base` is the pull request's base commit; the diff is taken from its merge
 * base with the head.
 */
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { loadConfigFromFile } from 'vite'
import {
  classify,
  discoverUnits,
  git,
  packageDir,
  packagePrefix,
} from './lib.mjs'

const workflowPath = '.github/workflows/mutation-testing.yml'

/** The repository paths whose change re-checks every unit. */
const checkInputs = async () => {
  const inputs = [
    `${packagePrefix}/stryker.config.mjs`,
    `${packagePrefix}/vitest.mutation.config.ts`,
    `${packagePrefix}/vitest.config.ts`,
    `${packagePrefix}/scripts/mutation/`,
    workflowPath,
  ]
  // Shared test setup: every setup file the Vitest configuration names.
  const loaded = await loadConfigFromFile(
    { command: 'serve', mode: 'test' },
    resolve(packageDir, 'vitest.config.ts'),
  )
  const test = loaded?.config?.test ?? {}
  const setups = [
    test.setupFiles,
    ...(test.projects ?? []).map((project) => project?.test?.setupFiles),
  ]
    .flat()
    .filter((file) => typeof file === 'string')
  for (const file of setups) {
    inputs.push(
      `${packagePrefix}/${resolve(packageDir, file).slice(packageDir.length + 1)}`,
    )
  }
  return inputs
}

const emit = (plan) => {
  console.log(JSON.stringify(plan, null, 2))
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      [
        `mode=${plan.mode}`,
        `reason=${plan.reason}`,
        `merge_base=${plan.mergeBase ?? ''}`,
        `units=${JSON.stringify(plan.units)}`,
        '',
      ].join('\n'),
    )
  }
}

export const plan = async ({ event, base, head = 'HEAD' }) => {
  if (event === 'merge_group') {
    return {
      mode: 'skip',
      reason:
        "merge-queue run: the pull request's own run already checked this change",
      mergeBase: null,
      units: [],
    }
  }
  const units = discoverUnits()
  if (event === 'workflow_dispatch') {
    return {
      mode: 'every',
      reason:
        'manual dispatch: every unit is mutated on the head, with no base run and nothing counted as added or changed',
      mergeBase: null,
      units: units.map((unit) => ({ unit, base: false })),
    }
  }
  if (!base) throw new Error('plan: --base is required for a pull request')
  const mergeBase = git(['merge-base', base, head]).trim()
  const changes = git([
    'diff',
    '--name-status',
    '--no-renames',
    mergeBase,
    head,
  ])
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split('\t')
      return { status, path }
    })

  const inputs = await checkInputs()
  const touchedInputs = changes
    .map(({ path }) => path)
    .filter((path) =>
      inputs.some((input) =>
        input.endsWith('/') ? path.startsWith(input) : path === input,
      ),
    )
  if (touchedInputs.length > 0) {
    return {
      mode: 'every',
      reason: `the check's own inputs changed (${touchedInputs.join(', ')}): every unit is mutated on the head and the base`,
      mergeBase,
      units: units.map((unit) => ({ unit, base: true })),
    }
  }

  const touched = new Map()
  for (const { status, path } of changes) {
    if (status === 'D' || !path.startsWith(`${packagePrefix}/`)) continue
    const found = classify(path.slice(packagePrefix.length + 1))
    if (!found || found.kind === 'type-test' || !units.includes(found.unit))
      continue
    const entry = touched.get(found.unit) ?? { unit: found.unit, base: false }
    if (found.kind === 'source') entry.base = true
    touched.set(found.unit, entry)
  }
  if (touched.size > 0) {
    const list = [...touched.values()]
    return {
      mode: 'units',
      reason: `added or changed unit source or runtime tests: ${list.map((entry) => entry.unit).join(', ')}`,
      mergeBase,
      units: list,
    }
  }
  return {
    mode: 'skip',
    reason:
      "no unit source or runtime test was added or changed, and none of the check's inputs changed (only type tests, package-level tests, lockfile, documentation or deleted tests, or files outside the units)",
    mergeBase,
    units: [],
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({
    options: {
      event: { type: 'string' },
      base: { type: 'string' },
      head: { type: 'string' },
    },
  })
  emit(await plan({ event: values.event ?? 'pull_request', ...values }))
}
