import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

import { PATH_TABLE } from '../merge-pass.mjs'
import { sampleRepo } from './support.mjs'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const script = join(repoRoot, 'scripts', 'merge-pass.mjs')
const profile = readFileSync(
  join(repoRoot, '.agents', 'orchestration.yml'),
  'utf8',
)

const HARNESS = [
  'pnpm --filter @pathableai/harness check',
  'pnpm --filter @pathableai/harness test',
]
const CLAIMS = [
  'pnpm --filter @pathableai/harness test:claims',
  'pnpm --filter @pathableai/harness check:claims:sharded --base origin/main',
]
const WALKS =
  'pnpm --filter @pathableai/behaviour-harness test:browser:react --fully-parallel --workers=4'
/** The later-stage checks that paths route. */
const LATER = [...HARNESS, ...CLAIMS, WALKS]

const lines = (...changed) =>
  Array.from({ length: 12 }, (_, index) =>
    changed.includes(index) ? `changed ${index}` : `line ${index}`,
  ).join('\n') + '\n'

let repo
let fullPass

/** A repository whose work branch has passed a full pass, with `base` on both sides. */
const start = (base = {}) => {
  repo.git('checkout', '--quiet', 'main')
  repo.commit('chore: base', {
    '.agents/orchestration.yml': profile,
    ...base,
  })
  repo.git('checkout', '--quiet', 'work/button-focus')
  repo.git('merge', '--quiet', '--ff-only', 'main')
  fullPass = repo.git('rev-parse', 'HEAD')
}

const onMain = (files) => {
  repo.git('checkout', '--quiet', 'main')
  repo.commit('feat: main side', files)
  repo.git('checkout', '--quiet', 'work/button-focus')
}

/** A branch commit that the full pass covers. */
const beforeFullPass = (files) => {
  fullPass = repo.commit('feat: branch side', files)
}

const merge = (...flags) =>
  spawnSync('git', ['merge', '--quiet', '--no-ff', ...flags, 'main'], {
    cwd: repo.dir,
    encoding: 'utf8',
  })

const write = (path, content) => writeFileSync(join(repo.dir, path), content)

const run = (...args) =>
  spawnSync(process.execPath, [script, ...args], {
    cwd: repo.dir,
    encoding: 'utf8',
  })

const pass = (...extra) => {
  const result = run('--full-pass', fullPass, '--main', 'main', ...extra)
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

/** The later-stage commands the output routes and those it does not. */
const later = (output) => {
  const [routed, skipped] = output.split('Carried forward from ')
  const commands = (text) =>
    text.split('\n').map((line) => line.split('  # ')[0].trim())
  return {
    routed: LATER.filter((command) => commands(routed).includes(command)),
    skipped: LATER.filter((command) => commands(skipped).includes(command)),
  }
}

/** Asserts the checks paths route; the one no CI job runs is always there. */
const assertRouted = (output, expected) => {
  assert.match(output, /^ {2}pnpm test:storybook-styles {2}# always/m)
  assert.deepEqual(later(output), {
    routed: LATER.filter((command) => expected.includes(command)),
    skipped: LATER.filter((command) => !expected.includes(command)),
  })
}

/** The paths listed under one heading. */
const listed = (output, heading) => {
  const rest = output.split(`\n${heading}:\n`)[1].split('\n')
  const end = rest.findIndex((line) => !line.startsWith('  '))
  return rest
    .slice(0, end)
    .map((line) => line.trim())
    .filter((line) => line !== 'none')
}

const BOTH = 'Changed on both sides'
const HAND = "Conflicted or differing from Git's merge"
const OWN = 'Changed by the branch since the full pass'
const LEFT_OUT = 'README.md files left out'
const NOT_ROUTED = "Not routed by the branch's paths"

beforeEach(() => {
  repo = sampleRepo()
})
afterEach(() => {
  repo.remove()
})

describe('V-001 routing', () => {
  void it('routes no later check when each side changes its own files', () => {
    start()
    onMain({ 'harness/main.mjs': 'main\n' })
    beforeFullPass({ 'packages/styles/branch.js': 'branch\n' })
    merge()
    const output = pass()
    assertRouted(output, [])
    for (const heading of [BOTH, HAND, OWN, LEFT_OUT]) {
      assert.deepEqual(listed(output, heading), [])
    }
    assert.match(output, /^Stage 1 \(together\):\n {2}pnpm lint$/m)
    assert.match(output, /^Stage 2 \(in order\):\n {2}pnpm build$/m)
    assert.doesNotMatch(output, /^Stage [346]/m)
    assert.deepEqual(listed(output, `Carried forward from ${fullPass}`), [
      WALKS,
    ])
    assert.deepEqual(listed(output, NOT_ROUTED), [...HARNESS, ...CLAIMS])
    assert.match(output, /after a failed merge group, add each check/i)
  })

  void it('carries nothing forward for a branch whose diff routes no later check', () => {
    start()
    onMain({ 'packages/styles/main.js': 'main\n' })
    beforeFullPass({ 'docs/branch.md': 'branch\n' })
    merge()
    const output = pass()
    assert.deepEqual(listed(output, `Carried forward from ${fullPass}`), [])
    assert.deepEqual(listed(output, NOT_ROUTED), LATER)
  })

  void it('routes a file both sides changed cleanly', () => {
    start({ 'harness/both.mjs': lines() })
    onMain({ 'harness/both.mjs': lines(10) })
    beforeFullPass({ 'harness/both.mjs': lines(1) })
    merge()
    const output = pass()
    assert.deepEqual(listed(output, BOTH), ['harness/both.mjs'])
    assert.deepEqual(listed(output, HAND), [])
    assertRouted(output, [...HARNESS, ...CLAIMS])
    assert.match(output, /harness check {2}# harness\/both\.mjs$/m)
    assert.match(output, /^Stage 3 \(together\):$/m)
    assert.match(output, /^Stage 4 \(in order\):$/m)
  })

  void it('leaves a README.md both sides changed out', () => {
    start({ 'components/README.md': lines() })
    onMain({ 'components/README.md': lines(10) })
    beforeFullPass({ 'components/README.md': lines(1) })
    merge()
    const output = pass()
    assert.deepEqual(listed(output, BOTH), [])
    assert.deepEqual(listed(output, LEFT_OUT), ['components/README.md'])
    assertRouted(output, [])
  })

  void it('routes other Markdown both sides changed', () => {
    const paths = ['components/README-notes.md', 'components/pages/a.md']
    const files = (content) =>
      Object.fromEntries(paths.map((path) => [path, content]))
    start(files(lines()))
    onMain(files(lines(10)))
    beforeFullPass(files(lines(1)))
    merge()
    const output = pass()
    assert.deepEqual(listed(output, BOTH), paths)
    assert.deepEqual(listed(output, LEFT_OUT), [])
    assertRouted(output, LATER)
  })

  void it('routes a resolved conflict, but not a conflicted README.md', () => {
    start({ 'apps/storybook/a.js': lines(), 'harness/README.md': lines() })
    onMain({ 'apps/storybook/a.js': lines(1), 'harness/README.md': lines(1) })
    beforeFullPass({
      'apps/storybook/a.js': lines(1, 2),
      'harness/README.md': lines(1, 2),
    })
    assert.notEqual(merge().status, 0)
    write('apps/storybook/a.js', lines(3))
    write('harness/README.md', lines(3))
    repo.git('commit', '--quiet', '--all', '--no-edit')
    const output = pass()
    assert.deepEqual(listed(output, HAND), ['apps/storybook/a.js'])
    assert.deepEqual(listed(output, LEFT_OUT), ['harness/README.md'])
    assertRouted(output, [WALKS])
  })

  void it('routes a hand edit inside the merge, in progress or committed', () => {
    start({ 'packages/styles/hand.js': 'base\n' })
    onMain({ 'docs/main.md': 'main\n' })
    beforeFullPass({ 'docs/branch.md': 'branch\n' })
    merge('--no-commit')
    write('packages/styles/hand.js', 'edited\n')
    write('harness-untracked.txt', 'new\n')
    const pending = pass()
    assert.match(pending, /merge in progress \(main [0-9a-f]{40}\)/)
    assert.deepEqual(listed(pending, HAND), [
      'harness-untracked.txt',
      'packages/styles/hand.js',
    ])
    assertRouted(pending, [WALKS])
    repo.git('add', '--all')
    repo.git('commit', '--quiet', '--no-edit')
    const committed = pass()
    assert.match(committed, /merge [0-9a-f]{40} \(main [0-9a-f]{40}\)/)
    assert.deepEqual(listed(committed, HAND), listed(pending, HAND))
    assert.deepEqual(later(committed), later(pending))
  })

  void it('routes own commits after the full pass, README.md included', () => {
    start()
    onMain({ 'docs/main.md': 'main\n' })
    merge()
    repo.commit('docs: readme', { 'components/README.md': 'own\n' })
    const output = pass()
    assert.deepEqual(listed(output, OWN), ['components/README.md'])
    assert.deepEqual(listed(output, LEFT_OUT), [])
    assertRouted(output, [...HARNESS, ...CLAIMS, WALKS])
  })

  void it('routes uncommitted work without --head and ignores it with --head', () => {
    start()
    onMain({ 'docs/main.md': 'main\n' })
    merge()
    write('src/app.ts', 'export const app = 2\n')
    write('pnpm-lock.yaml', 'lock\n')
    const output = pass()
    assert.deepEqual(listed(output, OWN), ['pnpm-lock.yaml', 'src/app.ts'])
    assertRouted(output, [...HARNESS, WALKS])
    assertRouted(pass('--head', 'HEAD'), [])
  })

  void it('judges both of two merges', () => {
    start({ 'harness/one.mjs': lines(), 'apps/storybook/two.js': lines() })
    onMain({ 'harness/one.mjs': lines(10) })
    beforeFullPass({
      'harness/one.mjs': lines(1),
      'apps/storybook/two.js': lines(1),
    })
    merge()
    onMain({ 'apps/storybook/two.js': lines(10) })
    merge()
    const output = pass()
    assert.deepEqual(listed(output, BOTH), [
      'apps/storybook/two.js',
      'harness/one.mjs',
    ])
    assertRouted(output, [...HARNESS, ...CLAIMS, WALKS])
    assert.equal(output.split('\n')[0].match(/\(main /g).length, 2)
  })

  void it('routes both names of a file renamed on one side and edited on the other', () => {
    start({ 'harness/old.mjs': lines(), 'apps/storybook/keep.js': 'keep\n' })
    onMain({ 'harness/old.mjs': lines(10) })
    repo.git('mv', 'harness/old.mjs', 'apps/storybook/new.mjs')
    fullPass = repo.commit('refactor: move', {})
    merge()
    const output = pass()
    assert.deepEqual(listed(output, BOTH), [
      'apps/storybook/new.mjs',
      'harness/old.mjs',
    ])
    assertRouted(output, [...HARNESS, ...CLAIMS, WALKS])
  })

  void it('defaults --main to origin/main', () => {
    start()
    onMain({ 'docs/main.md': 'main\n' })
    merge()
    repo.git('update-ref', 'refs/remotes/origin/main', 'main')
    assert.equal(run('--full-pass', fullPass).status, 0)
  })
})

describe('V-002 errors', () => {
  const fails = (args, message) => {
    const result = run(...args)
    assert.equal(result.status, 2, result.stdout)
    assert.equal(result.stdout, '')
    assert.match(result.stderr, message)
  }
  const args = () => ['--full-pass', fullPass, '--main', 'main']
  const merged = () => {
    start()
    onMain({ 'docs/main.md': 'main\n' })
    merge()
  }

  void it('rejects a usage error', () => {
    merged()
    fails([], /--full-pass is required/)
    fails(['--full-pass'], /needs a value/)
    fails([...args(), '--json'], /Unknown argument/)
  })
  void it('rejects a git error', () => {
    merged()
    fails(['--full-pass', 'nope', '--main', 'main'], /git/)
    fails(['--full-pass', fullPass, '--main', 'nope'], /git/)
  })
  void it('rejects a branch with no merge since the full pass', () => {
    start()
    fails(args(), /No merge/)
  })
  void it('rejects a merge of something other than main', () => {
    merged()
    repo.git('update-ref', 'refs/heads/main', fullPass)
    fails(args(), /not an ancestor/)
  })
  void it('rejects a merge with more than two parents', () => {
    start()
    for (const name of ['one', 'two']) {
      repo.git('checkout', '--quiet', '-b', name, fullPass)
      repo.commit(`feat: ${name}`, { [`docs/${name}.md`]: 'x\n' })
    }
    repo.git('checkout', '--quiet', 'work/button-focus')
    repo.git('merge', '--quiet', '--no-ff', 'one', 'two')
    fails(args(), /more than two parents/)
  })
  void it('rejects a merge with no merge base', () => {
    start()
    repo.git('checkout', '--quiet', '--orphan', 'other')
    repo.commit('chore: unrelated', { 'docs/other.md': 'x\n' })
    repo.git('checkout', '--quiet', 'work/button-focus')
    repo.git('merge', '--quiet', '--allow-unrelated-histories', 'other')
    fails(['--full-pass', fullPass, '--main', 'other'], /shallow/)
  })
  void it('rejects a full-pass commit off the first-parent chain', () => {
    merged()
    fails(['--full-pass', 'main', '--main', 'main'], /first-parent/)
  })
  void it('rejects unresolved entries in a merge in progress', () => {
    start({ 'docs/a.md': lines() })
    onMain({ 'docs/a.md': lines(1) })
    beforeFullPass({ 'docs/a.md': lines(1, 2) })
    merge()
    fails(args(), /Unresolved/)
  })
  void it('rejects a later-stage check with no path entry', () => {
    merged()
    write(
      '.agents/orchestration.yml',
      profile.replace(
        '        - pnpm test:storybook-styles\n',
        '        - pnpm test:storybook-styles\n        - pnpm test:new\n',
      ),
    )
    fails(args(), /pnpm test:new/)
  })
})

describe('V-003 path table', () => {
  const agents = readFileSync(join(repoRoot, 'AGENTS.md'), 'utf8')
  const rowPaths = (name) => {
    const row = agents.split('\n').find((line) => line.startsWith(`| ${name} `))
    assert.ok(row, name)
    const when = row.split('|')[2].split(/`(?:pnpm|node) /)[0]
    const paths = [...when.matchAll(/`([^`]+)`/g)]
      .map((match) => match[1])
      .filter((token) => /[./]/.test(token))
      .map((path) => {
        const full = join(repoRoot, path)
        if (path.endsWith('/**')) return path.slice(0, -2)
        const isDirectory = existsSync(full) && statSync(full).isDirectory()
        return isDirectory && !path.endsWith('/') ? `${path}/` : path
      })
    return [...new Set(paths)].sort()
  }
  const rows = {
    'pnpm --filter @pathableai/harness check': 'The harness checks',
    'pnpm --filter @pathableai/harness test': 'The harness checks',
    'pnpm --filter @pathableai/harness test:claims':
      'Accessibility claims check',
    'pnpm --filter @pathableai/harness check:claims:sharded*':
      'Accessibility claims check',
    [WALKS]: 'React behaviour walks',
  }

  void it('holds exactly the paths of each row in AGENTS.md', () => {
    const routed = Object.keys(PATH_TABLE).filter(
      (command) => !PATH_TABLE[command].always,
    )
    assert.deepEqual(routed.sort(), Object.keys(rows).sort())
    for (const [command, row] of Object.entries(rows)) {
      assert.deepEqual(
        [...PATH_TABLE[command].paths].sort(),
        rowPaths(row),
        command,
      )
    }
  })

  void it('has an entry for every later-stage check of the profile', () => {
    const stages = parse(profile).checks.stages
    for (const check of stages.slice(2).flatMap((stage) => stage.checks)) {
      assert.ok(Object.hasOwn(PATH_TABLE, check), check)
    }
  })
})
