import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, it } from 'node:test'

import { parseArgs, redOnBase } from '../red-on-base.mjs'
import { sampleRepo } from './support.mjs'

const repos = []
afterEach(() => {
  for (const repo of repos.splice(0)) repo.remove()
})

const setup = () => {
  const repo = sampleRepo()
  repos.push(repo)
  repo.commit('feat: value', { 'src/value.mjs': 'export const value = 1\n' })
  return repo
}

const snapshot = (repo, files) => ({
  contents: files.map((file) => readFileSync(join(repo.dir, file), 'utf8')),
  status: repo.git('status', '--porcelain'),
})

const worktreePaths = (repo) =>
  repo
    .git('worktree', 'list', '--porcelain')
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length))

const testFile = (assertion) =>
  `import assert from 'node:assert/strict'
import { test } from 'node:test'
import { value } from '../src/value.mjs'

test('value', () => {
  ${assertion}
})
`

const run = (repo, options) =>
  redOnBase({
    base: 'HEAD',
    build: [],
    expect: 'red',
    paths: [],
    root: repo.dir,
    ...options,
  })

describe('redOnBase', () => {
  it('reports red for a real change and leaves no trace', () => {
    const repo = setup()
    writeFileSync(join(repo.dir, 'src/value.mjs'), 'export const value = 2\n')
    mkdirTest(repo, testFile('assert.equal(value, 2)'))
    const files = ['src/value.mjs', 'test/value.test.mjs']
    const before = snapshot(repo, files)

    const result = run(repo, {
      check: 'node --test test/value.test.mjs',
      paths: ['test/value.test.mjs'],
    })

    assert.equal(result.verdict, 'red')
    assert.equal(result.code, 0)
    assert.deepEqual(worktreePaths(repo), [repo.dir])
    assert.deepEqual(snapshot(repo, files), before)
  })

  it('reports passes-on-base for a tautological test', () => {
    const repo = setup()
    writeFileSync(join(repo.dir, 'src/value.mjs'), 'export const value = 2\n')
    mkdirTest(repo, testFile('assert.equal(value, value)'))

    const result = run(repo, {
      check: 'node --test test/value.test.mjs',
      paths: ['test/value.test.mjs'],
    })

    assert.equal(result.verdict, 'passes-on-base')
    assert.equal(result.code, 1)
  })

  it('reports error when the base build fails and does not run the check', () => {
    const repo = setup()
    mkdirTest(repo, testFile('assert.equal(value, 2)'))
    const marker = join(repo.dir, 'check-ran')
    const before = snapshot(repo, ['test/value.test.mjs'])

    const result = run(repo, {
      build: ['node -e "process.exit(1)"'],
      check: `touch ${marker}`,
      paths: ['test/value.test.mjs'],
    })

    assert.equal(result.verdict, 'error')
    assert.equal(result.code, 2)
    assert.equal(existsSync(marker), false)
    assert.deepEqual(worktreePaths(repo), [repo.dir])
    assert.deepEqual(snapshot(repo, ['test/value.test.mjs']), before)
  })

  it('removes its temporary directory', () => {
    const repo = setup()
    mkdirTest(repo, testFile('assert.equal(value, 1)'))

    const result = run(repo, {
      check: 'pwd',
      paths: ['test/value.test.mjs'],
    })

    assert.equal(result.verdict, 'passes-on-base')
    const seen = /(\S+\/base)\s*$/m.exec(result.output)
    assert.ok(seen)
    assert.equal(existsSync(seen[1]), false)
    assert.equal(existsSync(dirname(seen[1])), false)
  })

  it('reports error, not red, for a check killed by a signal', () => {
    const repo = setup()
    const result = run(repo, { check: 'kill -9 $$' })

    assert.equal(result.verdict, 'error')
    assert.equal(result.code, 2)
    assert.match(result.output, /did not complete/)
  })

  it('reports error, not red, when the shell forks a check that is killed', () => {
    const repo = setup()
    const result = run(repo, {
      check: 'true && node -e "process.kill(process.pid, 9)"',
    })

    assert.equal(result.verdict, 'error')
    assert.equal(result.code, 2)
    assert.match(result.output, /did not complete \(exit status 137\)/)
  })

  it('reports error, not red, for a check that cannot start', () => {
    const repo = setup()
    const result = run(repo, { check: 'no-such-command-red-on-base' })

    assert.equal(result.verdict, 'error')
    assert.equal(result.code, 2)
    assert.match(result.output, /did not complete \(exit status 127\)/)
  })

  it('does not overflow on more than 1 MiB of output', () => {
    const repo = setup()
    const result = run(repo, {
      check: `node -e "process.stdout.write('x'.repeat(2 * 1024 * 1024))"`,
    })

    assert.equal(result.verdict, 'passes-on-base')
    assert.equal(result.code, 1)
  })

  it('reports green with --expect green on an unchanged check', () => {
    const repo = setup()
    mkdirTest(repo, testFile('assert.equal(value, 1)'))

    const result = run(repo, {
      check: 'node --test test/value.test.mjs',
      expect: 'green',
      paths: ['test/value.test.mjs'],
    })

    assert.equal(result.verdict, 'green')
    assert.equal(result.code, 0)
  })

  it('reports fails-on-base with --expect green on a failing check', () => {
    const repo = setup()
    const result = run(repo, { check: 'false', expect: 'green' })

    assert.equal(result.verdict, 'fails-on-base')
    assert.equal(result.code, 1)
  })
})

describe('parseArgs', () => {
  const repo = () => {
    const sample = setup()
    mkdirTest(sample, testFile('assert.equal(value, 1)'))
    return sample
  }

  it('parses a complete command line', () => {
    const sample = repo()
    const parsed = parseArgs(
      [
        '--base',
        'HEAD',
        '--build',
        'true',
        '--check',
        'true',
        '--',
        'test/value.test.mjs',
      ],
      sample.dir,
    )
    assert.equal(parsed.base, 'HEAD')
    assert.deepEqual(parsed.build, ['true'])
    assert.equal(parsed.expect, 'red')
    assert.deepEqual(parsed.paths, ['test/value.test.mjs'])
  })

  it('rejects a missing --base or --check', () => {
    const sample = repo()
    assert.throws(() => parseArgs(['--check', 'true'], sample.dir), /--base/)
    assert.throws(() => parseArgs(['--base', 'HEAD'], sample.dir), /--check/)
  })

  it('rejects a path outside the repository and a missing path', () => {
    const sample = repo()
    const args = ['--base', 'HEAD', '--check', 'true']
    assert.throws(
      () => parseArgs([...args, '../outside'], sample.dir),
      /outside/,
    )
    assert.throws(
      () => parseArgs([...args, 'test/missing.mjs'], sample.dir),
      /exist/,
    )
  })
})

function mkdirTest(repo, content) {
  mkdirSync(join(repo.dir, 'test'), { recursive: true })
  writeFileSync(join(repo.dir, 'test/value.test.mjs'), content)
}
