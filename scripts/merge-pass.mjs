#!/usr/bin/env node
/**
 * The checks of the merge pass, which a lead runs after merging main into a
 * branch. It runs every check of the profile's first two stages, each check
 * of a later stage that no CI job runs, and each other check of a later stage
 * whose paths match a path that:
 *
 * - both sides of a merge changed (README.md files left out),
 * - had a conflict, or whose merged content differs from what Git merged by
 *   itself (README.md files left out), or
 * - the branch's own non-merge commits, or uncommitted work, changed since the
 *   full pass.
 *
 * Every other later-stage check that the branch's whole diff routes is carried
 * forward from the full pass. The script cannot know which checks that pass
 * ran, so the lead runs any listed one it did not.
 *
 *   node scripts/merge-pass.mjs --full-pass <rev> [--head <rev>] [--main <ref>]
 *
 * --main defaults to origin/main. Without --head it judges HEAD plus the merge
 * in progress or the uncommitted work. --head replays a past merge: it judges
 * only that commit and ignores uncommitted work, so never use it to choose the
 * checks of a pass. The stages are read from `.agents/orchestration.yml`.
 *
 * Exit codes: 0 success; 2 usage error, git error or a history it cannot judge.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { matchesPattern } from '@pathableai/behaviour-harness/oracle'
import { parse } from 'yaml'

const MAX_BUFFER = 256 * 1024 * 1024
const SHOWN_PATHS = 3

const HARNESS_PATHS = [
  'harness/',
  'fixtures/',
  'packages/styles/src/**/*.scss',
  'components/*.md',
  'components/pages/*.md',
  'pnpm-lock.yaml',
]
const CLAIMS_PATHS = [
  'components/*.md',
  'components/pages/*.md',
  'fixtures/',
  'packages/styles/src/',
  'harness/',
]

/**
 * Each later-stage check of the profile, with the paths of its row in the
 * "Before committing" table of AGENTS.md and, where the profile entry ends in
 * `*`, the command to print. A check marked `always` runs whatever the paths:
 * no CI job runs it, so nothing after this pass would find what it misses.
 *
 * @type {Readonly<Record<string, { paths: readonly string[], print?: string } | { always: true }>>}
 */
export const PATH_TABLE = {
  'pnpm --filter @pathableai/harness check': { paths: HARNESS_PATHS },
  'pnpm --filter @pathableai/harness test': { paths: HARNESS_PATHS },
  'pnpm --filter @pathableai/harness test:claims': { paths: CLAIMS_PATHS },
  'pnpm --filter @pathableai/harness check:claims:sharded*': {
    paths: CLAIMS_PATHS,
    print:
      'pnpm --filter @pathableai/harness check:claims:sharded --base origin/main',
  },
  'pnpm test:storybook-styles': { always: true },
  'pnpm --filter @pathableai/behaviour-harness test:browser:react --fully-parallel --workers=4':
    {
      paths: [
        'packages/behaviour-harness/',
        'packages/behaviour-specification/',
        'packages/react/',
        'packages/styles/',
        'packages/styles-build/',
        'packages/storybook-contracts/',
        'apps/storybook/',
        'scripts/component-docs/',
        'components/',
        'fixtures/',
        'patches/',
        'package.json',
        'pnpm-lock.yaml',
        'pnpm-workspace.yaml',
        '.node-version',
        '.github/actions/setup/',
        '.github/actions/conformance-time/',
        '.github/workflows/ci-full.yml',
      ],
    },
}

/**
 * Parses the command line. Throws an Error with a usage message.
 *
 * @param {readonly string[]} argv
 * @returns {{ fullPass: string, head: string, main: string }}
 */
export const parseArgs = (argv) => {
  const options = { fullPass: '', head: '', main: 'origin/main' }
  const keys = { '--full-pass': 'fullPass', '--head': 'head', '--main': 'main' }
  const rest = [...argv]
  while (rest.length > 0) {
    const arg = rest.shift()
    if (!Object.hasOwn(keys, arg)) throw new Error(`Unknown argument ${arg}`)
    const value = rest.shift()
    if (!value) throw new Error(`${arg} needs a value`)
    options[keys[arg]] = value
  }
  if (!options.fullPass) throw new Error('--full-pass is required')
  return options
}

/** Runs git and fails on any exit status not in `allowed`. */
const run = (cwd, args, allowed = [0]) => {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
  })
  if (result.error) throw result.error
  if (!allowed.includes(result.status)) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`)
  }
  return result
}

const fields = (text) => text.split('\0').filter((field) => field !== '')

const lines = (text) => text.split('\n').filter((line) => line !== '')

const commitOf = (root, rev) =>
  run(root, ['rev-parse', '--verify', `${rev}^{commit}`]).stdout.trim()

/** Paths that differ between two trees, or between a tree and the working tree. */
const diff = (root, ...revs) =>
  fields(
    run(root, ['diff', '--no-renames', '--name-only', '-z', ...revs, '--'])
      .stdout,
  )

const untracked = (root) =>
  fields(run(root, ['ls-files', '--others', '--exclude-standard', '-z']).stdout)

const intersection = (left, right) => {
  const other = new Set(right)
  return left.filter((path) => other.has(path))
}

/** The parents MERGE_HEAD names; empty when no merge is in progress. */
const mergeHeads = (root) => {
  const file = resolve(
    root,
    run(root, ['rev-parse', '--git-path', 'MERGE_HEAD']).stdout.trim(),
  )
  return existsSync(file) ? lines(readFileSync(file, 'utf8')) : []
}

/**
 * The merges and non-merge commits on the first-parent chain since the full
 * pass. A merge without a `commit` is the one in progress.
 */
const history = (root, { fullPass, head }) => {
  const tip = commitOf(root, head || 'HEAD')
  const full = commitOf(root, fullPass)
  const chain = lines(run(root, ['rev-list', '--first-parent', tip]).stdout)
  const end = chain.indexOf(full)
  if (end === -1) {
    throw new Error(`${full} is not on the first-parent chain of ${tip}`)
  }
  const merges = []
  const commits = []
  for (const commit of chain.slice(0, end).reverse()) {
    const [, ...parents] = run(root, [
      'rev-list',
      '--parents',
      '--max-count=1',
      commit,
    ])
      .stdout.trim()
      .split(' ')
    if (parents.length > 1) merges.push({ commit, parents })
    else commits.push({ commit, parent: parents[0] })
  }
  const pending = head ? [] : mergeHeads(root)
  if (pending.length > 0) merges.push({ parents: [tip, ...pending] })
  return { full, merges, commits, inProgress: pending.length > 0 }
}

/**
 * The paths of one merge: those the branch side changed, those both sides
 * changed, and those Git did not merge alone.
 */
const mergePaths = (root, { commit, parents }, main) => {
  const name = commit ?? 'in progress'
  if (parents.length > 2) {
    throw new Error(`Merge ${name} has more than two parents`)
  }
  const [branch, theirs] = parents
  if (run(root, ['merge-base', '--is-ancestor', theirs, main], [0, 1]).status) {
    throw new Error(
      `Merge ${name}: ${theirs} is not an ancestor of ${main} (is it fetched?)`,
    )
  }
  const bases = lines(
    run(root, ['merge-base', '--all', branch, theirs], [0, 1]).stdout,
  )
  if (bases.length === 0) {
    throw new Error(`Merge ${name} has no merge base; the clone may be shallow`)
  }
  const [tree, ...conflicted] = fields(
    run(
      root,
      [
        'merge-tree',
        '--write-tree',
        '--name-only',
        '--no-messages',
        '-z',
        branch,
        theirs,
      ],
      [0, 1],
    ).stdout,
  )
  const ours = []
  const both = []
  for (const base of bases) {
    const branchSide = diff(root, base, branch)
    ours.push(...branchSide)
    both.push(...intersection(branchSide, diff(root, base, theirs)))
  }
  // A file one side renamed and the other edited shows only here.
  both.push(...intersection(diff(root, branch, tree), diff(root, theirs, tree)))
  const changed = commit
    ? diff(root, tree, commit)
    : [...diff(root, tree), ...untracked(root)]
  return { ours, both, byHand: [...conflicted, ...changed] }
}

const sorted = (paths) => [...new Set(paths)].sort()

const isReadme = (path) => basename(path) === 'README.md'

/**
 * The paths of each kind for the history since the full pass.
 *
 * @param {object} options
 * @param {string} options.root
 * @param {string} options.fullPass
 * @param {string} options.main
 * @param {string} [options.head]
 */
const collect = ({ root, fullPass, head, main }) => {
  const mainCommit = commitOf(root, main)
  const { full, merges, commits, inProgress } = history(root, {
    fullPass,
    head,
  })
  if (merges.length === 0) throw new Error(`No merge since ${full}`)
  if (inProgress && run(root, ['ls-files', '-u']).stdout !== '') {
    throw new Error('Unresolved index entries; resolve the merge first')
  }
  const perMerge = merges.map((merge) => mergePaths(root, merge, mainCommit))
  const own = commits.flatMap(({ commit, parent }) =>
    diff(root, parent, commit),
  )
  if (!head && !inProgress) own.push(...diff(root, 'HEAD'), ...untracked(root))
  const both = sorted(perMerge.flatMap((paths) => paths.both))
  const byHand = sorted(perMerge.flatMap((paths) => paths.byHand))
  return {
    full,
    merges,
    both: both.filter((path) => !isReadme(path)),
    byHand: byHand.filter((path) => !isReadme(path)),
    own: sorted(own),
    branch: sorted([
      ...perMerge.flatMap(({ ours }) => ours),
      ...byHand,
      ...own,
    ]),
    leftOut: sorted([...both, ...byHand].filter(isReadme)),
  }
}

/**
 * Splits the profile's stages into the checks to run, stage by stage, the
 * later-stage checks to carry forward, and those the branch's paths never
 * route.
 *
 * @param {readonly { checks: readonly string[], together?: boolean }[]} stages
 * @param {readonly string[]} paths the paths that route a later-stage check
 * @param {readonly string[]} branch every path of the branch's whole diff
 */
export const routeChecks = (stages, paths, branch) => {
  const toRun = []
  const carried = []
  const notRouted = []
  stages.forEach((stage, index) => {
    const checks = []
    for (const check of stage.checks) {
      if (index < 2) {
        checks.push({ command: check, paths: [] })
        continue
      }
      if (!Object.hasOwn(PATH_TABLE, check)) {
        throw new Error(`No path entry for the later-stage check ${check}`)
      }
      const entry = PATH_TABLE[check]
      if ('always' in entry) {
        checks.push({ command: check, paths: ['always: no CI job runs it'] })
        continue
      }
      const { paths: patterns, print = check } = entry
      const matches = (path) =>
        patterns.some((pattern) => matchesPattern(path, pattern))
      const matched = paths.filter(matches)
      if (matched.length > 0) checks.push({ command: print, paths: matched })
      else if (branch.some(matches)) carried.push(print)
      else notRouted.push(print)
    }
    if (checks.length > 0) {
      toRun.push({
        number: index + 1,
        together: stage.together === true,
        checks,
      })
    }
  })
  return { toRun, carried, notRouted }
}

const listing = (heading, items) => [
  `${heading}:`,
  ...(items.length === 0 ? ['none'] : items).map((item) => `  ${item}`),
]

const checkLine = ({ command, paths }) => {
  if (paths.length === 0) return `  ${command}`
  const more = paths.length - SHOWN_PATHS
  const shown = paths.slice(0, SHOWN_PATHS).join(', ')
  return `  ${command}  # ${shown}${more > 0 ? ` (+${more} more)` : ''}`
}

const format = ({ full, merges, both, byHand, own, leftOut }, routed) =>
  [
    [
      `Full pass ${full}`,
      ...merges.map(
        ({ commit, parents }) =>
          `merge ${commit ?? 'in progress'} (main ${parents[1]})`,
      ),
    ].join('; '),
    ...listing('Changed on both sides', both),
    ...listing("Conflicted or differing from Git's merge", byHand),
    ...listing('Changed by the branch since the full pass', own),
    ...listing('README.md files left out', leftOut),
    ...routed.toRun.flatMap(({ number, together, checks }) => [
      `Stage ${number} (${together ? 'together' : 'in order'}):`,
      ...checks.map(checkLine),
    ]),
    ...listing(`Carried forward from ${full}`, routed.carried),
    ...listing("Not routed by the branch's paths", routed.notRouted),
    'Reminder: run here any check listed as carried forward that the full pass did not run.',
    'Reminder: after a failed merge group, add each check that failed there.',
  ].join('\n')

const main = () => {
  try {
    const options = parseArgs(process.argv.slice(2))
    const root = run(process.cwd(), [
      'rev-parse',
      '--show-toplevel',
    ]).stdout.trim()
    const profile = parse(
      readFileSync(join(root, '.agents', 'orchestration.yml'), 'utf8'),
    )
    const found = collect({ root, ...options })
    const routed = routeChecks(
      profile.checks.stages,
      sorted([...found.both, ...found.byHand, ...found.own]),
      found.branch,
    )
    console.log(format(found, routed))
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : error}`)
    process.exitCode = 2
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main()
}
