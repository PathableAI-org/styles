import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, it } from 'node:test'

import {
  findFlags,
  formatFlags,
  parseArgs,
  stripComments,
  testChanges,
} from '../test-changes.mjs'
import { sampleRepo } from './support.mjs'

const script = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'test-changes.mjs',
)

const change = (status, path, before, after, oldPath) => ({
  status,
  path,
  before,
  after,
  ...(oldPath === undefined ? {} : { oldPath }),
})
const modify = (path, before, after) => change('M', path, before, after)
const kinds = (changes) => findFlags(changes).map((flag) => flag.kind)

describe('deleted-test', () => {
  void it('flags a deleted test file', () => {
    assert.deepEqual(kinds([change('D', 'src/a.test.mjs', 'x', null)]), [
      'deleted-test',
    ])
    assert.deepEqual(kinds([change('D', 'src/__tests__/a.ts', 'x', null)]), [
      'deleted-test',
    ])
    assert.deepEqual(kinds([change('D', 'a/b.feature', 'x', null)]), [
      'deleted-test',
    ])
    assert.deepEqual(kinds([change('D', 'a/b.stories.tsx', 'x', null)]), [
      'deleted-test',
    ])
  })
  void it('flags any rename of a test file, whatever the new name', () => {
    assert.deepEqual(
      findFlags([change('R', 'src/a.mjs', 'x', 'x', 'src/a.test.mjs')]),
      [
        {
          kind: 'deleted-test',
          path: 'src/a.test.mjs',
          detail: '(renamed to src/a.mjs)',
        },
      ],
    )
    assert.deepEqual(
      findFlags([change('R', 'src/b.test.mjs', 'x', 'x', 'src/a.test.mjs')]),
      [
        {
          kind: 'deleted-test',
          path: 'src/a.test.mjs',
          detail: '(renamed to src/b.test.mjs)',
        },
      ],
    )
    assert.deepEqual(kinds([modify('src/a.test.mjs', 'x', 'y')]), [])
  })
  void it('counts tests and assertions only outside string literals', () => {
    const code = "it('a', () => { expect(a).toBe(1) })\n"
    const text = `const s = "it('a', () => { expect(a).toBe(1) })"\n`
    const flags = findFlags([modify('a.test.mjs', code, text)])
    assert.deepEqual(
      flags.map((flag) => flag.kind),
      ['fewer-tests', 'fewer-assertions'],
    )
  })
  void it('does not flag a deleted source file or a deleted test-like markdown', () => {
    assert.deepEqual(kinds([change('D', 'src/a.mjs', 'x', null)]), [])
    assert.deepEqual(kinds([change('D', 'docs/a.test.md', 'x', null)]), [])
  })
})

describe('fewer-tests', () => {
  const two = "it('a', () => {})\ntest('b', () => {})\n"
  void it('flags a drop in test cases with the counts', () => {
    const flags = findFlags([modify('a.test.mjs', two, "it('a', () => {})\n")])
    assert.deepEqual(flags, [
      { kind: 'fewer-tests', path: 'a.test.mjs', detail: '(2 → 1)' },
    ])
  })
  void it('counts each and void it forms', () => {
    const before = "void it('a', () => {})\nit.each([1])('b', () => {})\n"
    assert.deepEqual(
      kinds([modify('a.test.mjs', before, "void it('a', () => {})\n")]),
      ['fewer-tests'],
    )
  })
  void it('flags fewer Gherkin scenarios', () => {
    const before = 'Scenario: a\nScenario Outline: b\n'
    assert.deepEqual(kinds([modify('a.feature', before, 'Scenario: a\n')]), [
      'fewer-tests',
    ])
  })
  void it('flags a renamed file that loses a test', () => {
    assert.deepEqual(
      kinds([
        change('R', 'b.test.mjs', two, "it('a', () => {})\n", 'a.test.mjs'),
      ]),
      ['deleted-test', 'fewer-tests'],
    )
  })
  void it('does not flag an equal count, a replaced test or a regexp .test( call', () => {
    assert.deepEqual(
      kinds([modify('a.test.mjs', two, two + 'x.test(y)\n')]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify('a.test.mjs', two, "it('a', () => {})\ntest('c', () => {})\n"),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          "it('a', () => {})\nx.test(y)\n",
          "it('a', () => {})\n",
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([modify('a.feature', 'Scenario: a\n', 'Scenario: b\n')]),
      [],
    )
  })
})

describe('comments', () => {
  const two = "it('a', f)\nit('b', f)\n"
  void it('counts a commented-out test as removed', () => {
    assert.deepEqual(
      kinds([modify('a.test.mjs', two, "it('a', f)\n// it('b', f)\n")]),
      ['fewer-tests'],
    )
    assert.deepEqual(
      kinds([modify('a.test.mjs', two, "it('a', f)\n/* it('b', f) */\n")]),
      ['fewer-tests'],
    )
    assert.deepEqual(
      kinds([modify('a.test.mjs', two, "it('a', f)\n/*\nit('b', f)\n*/\n")]),
      ['fewer-tests'],
    )
  })
  void it('counts a commented-out assertion as removed', () => {
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          'expect(x).toBe(1)\nexpect(y).toBe(2)\n',
          'expect(x).toBe(1)\n// expect(y).toBe(2)\n',
        ),
      ]),
      ['fewer-assertions'],
    )
  })
  void it('does not take // inside a string as a comment', () => {
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          two,
          "const u = 'http://x'; it('b', f)\nit('a', f)\n",
        ),
      ]),
      [],
    )
    assert.equal(stripComments("a = 'x//y' // c\n"), "a = 'x//y' \n")
  })
  void it('does not flag a skip inside a comment and keeps line numbers', () => {
    assert.deepEqual(
      kinds([change('A', 'a.test.mjs', null, "// it.skip('b', f)\n")]),
      [],
    )
    assert.deepEqual(
      findFlags([
        change('A', 'a.test.mjs', null, "/* a\nb */\nit.skip('x', f)\n"),
      ]).map((flag) => flag.line),
      [3],
    )
  })
})

describe('test-bearing files only', () => {
  void it('does not flag runtime code in a file with no tests or expect calls', () => {
    assert.deepEqual(
      kinds([modify('scripts/a.mjs', 'assert.ok(c)\nassert(d)\n', 'x\n')]),
      [],
    )
    assert.deepEqual(
      kinds([modify('scripts/a.mjs', 'x\n', 'x\nassert.ok(c)\n')]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'scripts/a.mjs',
          'x\n',
          'x\niter.skip(n)\nconst o = { todo: 1 }\n',
        ),
      ]),
      [],
    )
  })
  void it('flags a code file that has tests or expect calls at base or head', () => {
    assert.deepEqual(
      kinds([modify('a.mjs', "it('a', f)\n", "it('a', f)\nit.skip('b', f)\n")]),
      ['skip'],
    )
    assert.deepEqual(
      kinds([
        modify('src/contract.mjs', 'expect(a)\nexpect(b)\n', 'expect(a)\n'),
      ]),
      ['fewer-assertions'],
    )
    assert.deepEqual(
      kinds([modify('a.mjs', 'expect(a)\n', 'iter.skip(n)\n')]),
      ['skip', 'fewer-assertions'],
    )
  })
})

describe('unpaired quotes', () => {
  const two = "it('a', f)\nit('b', f)\nexpect(a)\nexpect(b)\n"
  const one = "it('a', f)\nexpect(a)\n"
  void it('counts later tests after a quote in a regex literal or JSX text', () => {
    for (const [path, head] of [
      ['a.test.mjs', "const re = /'/\n"],
      ['b.test.mjs', 'const re = /"/g\n'],
      ['c.test.tsx', "const el = <p>Don't</p>\n"],
    ]) {
      assert.deepEqual(
        kinds([modify(path, head + two, head + one)]),
        ['fewer-tests', 'fewer-assertions'],
        path,
      )
    }
  })
  void it('does not treat expect( inside a string as a test-bearing file', () => {
    assert.deepEqual(
      kinds([
        modify(
          'scripts/a.mjs',
          "const s = 'expect(a)'\n",
          "const s = 'expect(a)'\nassert.ok(c)\n",
        ),
      ]),
      [],
    )
  })
})

describe('skip', () => {
  void it('flags added skip forms with the line number and trimmed line', () => {
    const flags = findFlags([
      modify(
        'a.test.mjs',
        "it('a', () => {})\n",
        "it('a', () => {})\n  it.skip('b', () => {})\n",
      ),
    ])
    assert.deepEqual(flags, [
      {
        kind: 'skip',
        path: 'a.test.mjs',
        line: 2,
        detail: "`it.skip('b', () => {})`",
      },
    ])
  })
  void it('flags only, todo, x-forms and node:test options', () => {
    for (const line of [
      "it.only('b', f)",
      "it.todo('b')",
      "xit('b', f)",
      "xdescribe('b', f)",
      "xtest('b', f)",
      "it('b', { skip: true }, f)",
      "it('b', { todo: 'later' }, f)",
    ]) {
      assert.deepEqual(
        kinds([modify('a.test.mjs', '', `${line}\n`)]),
        ['skip'],
        line,
      )
    }
  })
  void it('flags a new file and a Gherkin @skip tag', () => {
    assert.deepEqual(
      kinds([change('A', 'a.test.mjs', null, "it.skip('b', f)\n")]),
      ['skip'],
    )
    assert.deepEqual(
      kinds([change('A', 'a.feature', null, '@skip\nScenario: a\n')]),
      ['skip'],
    )
  })
  void it('cuts the detail to 120 characters', () => {
    const [flag] = findFlags([
      change('A', 'a.test.mjs', null, `it.skip('${'x'.repeat(200)}')\n`),
    ])
    assert.equal(flag.detail.length, 122)
  })
  void it('does not flag a line that was already there or a near miss', () => {
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          "it.skip('b', f)\n",
          "it.skip('b', f)\nit('c', f)\n",
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          '',
          'const skipLink = 1\nconst skipped = { skipLink: 1 }\n',
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([change('A', 'a.feature', null, 'Scenario: skip the intro\n')]),
      [],
    )
    assert.deepEqual(kinds([change('A', 'a.md', null, 'it.skip(x)\n')]), [])
  })
})

describe('quoted markers', () => {
  void it('does not flag a skip written inside a string', () => {
    for (const line of [
      `const a = "it.skip('b', f)"`,
      "const a = 'it.only(x)'",
      'const a = `xit(1)`',
      "const a = 'say \\'it.skip(x)\\' now'",
    ]) {
      assert.deepEqual(kinds([modify('a.test.mjs', '', `${line}\n`)]), [], line)
    }
  })
  void it('still flags a real call with a string argument', () => {
    assert.deepEqual(kinds([modify('a.test.mjs', '', "it.skip('b', f)\n")]), [
      'skip',
    ])
    assert.deepEqual(
      kinds([modify('a.test.mjs', '', "const a = 'x'; it.skip('b', f)\n")]),
      ['skip'],
    )
  })
  void it('does not flag a loosened matcher written inside a string', () => {
    assert.deepEqual(
      kinds([modify('a.test.mjs', '', 'const s = "toBeDefined("\n')]),
      [],
    )
    assert.deepEqual(
      kinds([modify('a.test.mjs', '', "expect(a).toBeTruthy('m')\n")]),
      ['loosened-matcher'],
    )
  })
  void it('does not flag a test-only branch written inside a string', () => {
    assert.deepEqual(
      kinds([change('A', 'a.mjs', null, `const s = 'process.env.VITEST'\n`)]),
      [],
    )
    assert.deepEqual(
      kinds([change('A', 'a.mjs', null, `const s = "NODE_ENV === 'test'"\n`)]),
      [],
    )
    assert.deepEqual(
      kinds([
        change(
          'A',
          'a.mjs',
          null,
          "if (process.env.NODE_ENV === 'test') f('x')\n",
        ),
      ]),
      ['test-only-branch'],
    )
  })
})

describe('fewer-assertions', () => {
  void it('flags fewer expect and assert calls', () => {
    const before = 'expect(a)\nassert(b)\nassert.equal(c, d)\n'
    const flags = findFlags([
      modify('a.test.mjs', before, 'expect(a)\nassert(b)\n'),
    ])
    assert.deepEqual(flags, [
      { kind: 'fewer-assertions', path: 'a.test.mjs', detail: '(3 → 2)' },
    ])
  })
  void it('flags a renamed file with fewer assertions', () => {
    assert.deepEqual(
      kinds([
        change('R', 'b.test.mjs', 'expect(a)\nexpect(b)\n', '', 'a.test.mjs'),
      ]),
      ['deleted-test', 'fewer-assertions'],
    )
  })
  void it('does not flag equal counts, expect.any alone or a swapped assertion', () => {
    assert.deepEqual(
      kinds([
        modify(
          'a.mjs',
          'expect(a)\nexpect(b)\n',
          'expect(a)\nassert.equal(b, 1)\n',
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([modify('a.mjs', '', 'expect(a)\nvalue.assertion(1)\n')]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify('a.mjs', 'expect(a)\nvalue.assertion(1)\n', 'expect(a)\n'),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([modify('a.mjs', 'expect(a)\nvalue.assert(1)\n', 'expect(a)\n')]),
      [],
    )
    assert.deepEqual(
      kinds([modify('a.mjs', '', 'expect(a)\nexpect.any(Number)\n')]),
      ['loosened-matcher'],
    )
  })
})

describe('loosened-matcher', () => {
  void it('flags each loose matcher on an added line of a modified file', () => {
    for (const line of [
      'expect(a).toBeDefined()',
      'expect(a).toBeTruthy()',
      'expect(a).toEqual(expect.any(Object))',
      'expect(a).toEqual(expect.anything())',
      'expect(a.length).toBeGreaterThan(0)',
      'expect(a.length).toBeGreaterThanOrEqual(0)',
      'assert.ok(a)',
    ]) {
      const flags = findFlags([
        modify('a.test.mjs', '', `expect(a)\n${line}\n`),
      ])
      assert.deepEqual(
        flags.map((flag) => flag.kind),
        ['loosened-matcher'],
        line,
      )
      assert.equal(flags[0].line, 2)
    }
  })
  void it('does not flag a new file, an unchanged line or a stricter matcher', () => {
    assert.deepEqual(
      kinds([change('A', 'a.test.mjs', null, 'expect(a).toBeDefined()\n')]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          'expect(a).toBeDefined()\n',
          'expect(a).toBeDefined()\nexpect(b)\n',
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify('a.test.mjs', '', 'expect(a)\nexpect(a).toBeGreaterThan(1)\n'),
      ]),
      [],
    )
  })
})

describe('snapshot and fixture', () => {
  void it('flags a modified, deleted or renamed snapshot', () => {
    assert.deepEqual(findFlags([modify('a/__snapshots__/x.txt', 'a', 'b')]), [
      { kind: 'snapshot', path: 'a/__snapshots__/x.txt', detail: '(modified)' },
    ])
    assert.deepEqual(findFlags([change('D', 'a.snap', 'a', null)]), [
      { kind: 'snapshot', path: 'a.snap', detail: '(deleted)' },
    ])
    assert.deepEqual(findFlags([change('R', 'b.snap', 'a', 'a', 'a.snap')]), [
      { kind: 'snapshot', path: 'b.snap', detail: '(renamed from a.snap)' },
    ])
  })
  void it('flags a snapshot renamed to a non-snapshot path', () => {
    assert.deepEqual(findFlags([change('R', 'b.txt', 'a', 'a', 'a.snap')]), [
      { kind: 'snapshot', path: 'b.txt', detail: '(renamed from a.snap)' },
    ])
  })
  void it('does not flag a new snapshot', () => {
    assert.deepEqual(kinds([change('A', 'a.snap', null, 'a')]), [])
  })
  void it('flags a modified, deleted or renamed existing fixture', () => {
    assert.deepEqual(findFlags([modify('fixtures/button/a.html', 'a', 'b')]), [
      { kind: 'fixture', path: 'fixtures/button/a.html', detail: '(modified)' },
    ])
    assert.deepEqual(
      kinds([change('D', 'fixtures/button/a.html', 'a', null)]),
      ['fixture'],
    )
    assert.deepEqual(
      findFlags([
        change(
          'R',
          'fixtures/button/b.html',
          'a',
          'a',
          'fixtures/button/a.html',
        ),
      ]),
      [
        {
          kind: 'fixture',
          path: 'fixtures/button/b.html',
          detail: '(renamed from fixtures/button/a.html)',
        },
      ],
    )
  })
  void it('flags a fixture moved out of fixtures', () => {
    assert.deepEqual(
      findFlags([
        change('R', 'docs/a.html', 'a', 'a', 'fixtures/button/a.html'),
      ]),
      [
        {
          kind: 'fixture',
          path: 'docs/a.html',
          detail: '(renamed from fixtures/button/a.html)',
        },
      ],
    )
  })
  void it('flags every file under fixtures, the workspace code and top-level files included, but not the harness', () => {
    assert.deepEqual(kinds([modify('fixtures/checks/a.mjs', 'a', 'b')]), [
      'fixture',
    ])
    assert.deepEqual(kinds([modify('fixtures/README.md', 'a', 'b')]), [
      'fixture',
    ])
    assert.deepEqual(kinds([change('D', 'fixtures/README.md', 'a', null)]), [
      'fixture',
    ])
    // The harness is code beside the fixtures, not a fixture change.
    assert.ok(!kinds([modify('harness/axe.mjs', 'a', 'b')]).includes('fixture'))
  })
  void it('does not flag a new fixture or node_modules', () => {
    assert.deepEqual(
      kinds([change('A', 'fixtures/button/a.html', null, 'a')]),
      [],
    )
    assert.deepEqual(
      kinds([modify('fixtures/node_modules/a/x.html', 'a', 'b')]),
      [],
    )
  })
})

describe('test-only-branch', () => {
  void it('flags test-environment checks added to source code', () => {
    for (const line of [
      "if (process.env.NODE_ENV === 'test') return 1",
      'if ("test" !== process.env.NODE_ENV) return 1',
      'if (process.env.VITEST) return 1',
      'if (import.meta.env.VITEST) return 1',
      'if (process.env.JEST_WORKER_ID) return 1',
      'if (process.env.CI) return 1',
    ]) {
      const flags = findFlags([modify('src/a.mjs', 'x\n', `x\n${line}\n`)])
      assert.deepEqual(
        flags.map((flag) => flag.kind),
        ['test-only-branch'],
        line,
      )
    }
  })
  void it('does not flag a test file, production checks or a longer name', () => {
    assert.deepEqual(
      kinds([
        modify('src/a.test.mjs', 'x\n', 'x\nif (process.env.VITEST) 1\n'),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'src/a.mjs',
          'x\n',
          "x\nif (process.env.NODE_ENV === 'production') 1\n",
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([modify('src/a.mjs', 'x\n', 'x\nconst a = process.env.CIRCLE\n')]),
      [],
    )
  })
})

describe('dependency', () => {
  const pkg = (value) => `${JSON.stringify(value)}\n`
  void it('flags a package added to a runtime section', () => {
    const before = pkg({ dependencies: { a: '1.0.0' } })
    const after = pkg({
      dependencies: { a: '1.0.0', b: '^2.0.0' },
      peerDependencies: { c: '>=3' },
      optionalDependencies: { d: '4' },
      devDependencies: { e: '5' },
    })
    assert.deepEqual(
      findFlags([modify('packages/x/package.json', before, after)]).map(
        (flag) => flag.detail,
      ),
      [
        'dependencies b@^2.0.0',
        'optionalDependencies d@4',
        'peerDependencies c@>=3',
      ],
    )
  })
  void it('counts every entry of a new package.json', () => {
    assert.deepEqual(
      kinds([
        change(
          'A',
          'package.json',
          null,
          pkg({ dependencies: { a: '1', b: '2' } }),
        ),
      ]),
      ['dependency', 'dependency'],
    )
  })
  void it('does not flag a version bump, a devDependency or a removal', () => {
    const before = pkg({ dependencies: { a: '1.0.0', b: '1' } })
    assert.deepEqual(
      kinds([
        modify(
          'package.json',
          before,
          pkg({ dependencies: { a: '2.0.0' }, devDependencies: { z: '1' } }),
        ),
      ]),
      [],
    )
  })
  void it('reports invalid JSON as an error', () => {
    assert.throws(
      () => findFlags([modify('package.json', '{}', '{')]),
      /not valid JSON/,
    )
  })
})

describe('output', () => {
  void it('prints none when there are no flags', () => {
    assert.equal(formatFlags([]), 'Test changes: none')
  })
  void it('orders flags by kind, path and line', () => {
    const flags = findFlags([
      change('A', 'b.test.mjs', null, "it.skip('a', f)\nit.skip('b', f)\n"),
      change('D', 'a.test.mjs', 'x', null),
      change('A', 'a.test.mjs', null, "it.skip('a', f)\n"),
    ])
    assert.equal(
      formatFlags(flags),
      [
        'Test changes: 4 flag(s) to answer',
        '- deleted-test: a.test.mjs (deleted)',
        "- skip: a.test.mjs:1 `it.skip('a', f)`",
        "- skip: b.test.mjs:1 `it.skip('a', f)`",
        "- skip: b.test.mjs:2 `it.skip('b', f)`",
      ].join('\n'),
    )
  })
})

describe('parseArgs', () => {
  void it('parses base and head', () => {
    assert.deepEqual(parseArgs(['--base', 'main', '--head', 'x']), {
      base: 'main',
      head: 'x',
    })
    assert.deepEqual(parseArgs(['--base', 'main']), { base: 'main', head: '' })
  })
  void it('rejects a missing base, a missing value and an unknown option', () => {
    assert.throws(() => parseArgs([]), /--base is required/)
    assert.throws(() => parseArgs(['--base']), /needs a value/)
    assert.throws(
      () => parseArgs(['--base', 'a', '--nope']),
      /Unknown argument/,
    )
  })
})

describe('against a repository', () => {
  const repos = []
  afterEach(() => {
    for (const repo of repos.splice(0)) repo.remove()
  })
  const setup = () => {
    const repo = sampleRepo()
    repos.push(repo)
    repo.commit('test: add', {
      'src/a.test.mjs': "it('a', f)\nit('b', f)\n",
      'src/b.test.mjs': "it('c', f)\nit('d', f)\n",
      'fixtures/button/a.html': '<button>a</button>\n',
    })
    return repo
  }
  const cli = (repo, ...args) => {
    const result = spawnSync('node', [script, ...args], {
      cwd: repo.dir,
      encoding: 'utf8',
    })
    return { code: result.status, out: result.stdout, err: result.stderr }
  }

  void it('prints none and exits 0 when nothing changed', () => {
    const repo = setup()
    assert.deepEqual(cli(repo, '--base', 'HEAD'), {
      code: 0,
      out: 'Test changes: none\n',
      err: '',
    })
  })
  void it('compares the working tree, an untracked file included, and leaves the index alone', () => {
    const repo = setup()
    writeFileSync(join(repo.dir, 'src/a.test.mjs'), "it('a', f)\n")
    writeFileSync(join(repo.dir, 'src/new.test.mjs'), "it.skip('n', f)\n")
    const before = repo.git('status', '--porcelain')
    const result = cli(repo, '--base', 'HEAD')
    assert.equal(result.code, 1)
    assert.equal(
      result.out,
      [
        'Test changes: 2 flag(s) to answer',
        '- fewer-tests: src/a.test.mjs (2 → 1)',
        "- skip: src/new.test.mjs:1 `it.skip('n', f)`",
        '',
      ].join('\n'),
    )
    assert.equal(repo.git('status', '--porcelain'), before)
    assert.equal(repo.git('diff', '--cached', '--name-only'), '')
  })
  void it('ignores untracked files that are git-ignored', () => {
    const repo = setup()
    repo.commit('chore: ignore', { '.gitignore': 'ignored/\n' })
    mkdirSync(join(repo.dir, 'ignored'))
    writeFileSync(join(repo.dir, 'ignored/x.test.mjs'), "it.skip('n', f)\n")
    assert.equal(cli(repo, '--base', 'HEAD').code, 0)
  })
  void it('compares two commits with --head', () => {
    const repo = setup()
    const base = repo.git('rev-parse', 'HEAD')
    repo.commit('test: weaken', { 'src/a.test.mjs': "it('a', f)\n" })
    writeFileSync(join(repo.dir, 'src/b.test.mjs'), 'dirty\n')
    const result = cli(repo, '--base', base, '--head', 'HEAD')
    assert.equal(result.code, 1)
    assert.equal(
      result.out,
      'Test changes: 1 flag(s) to answer\n- fewer-tests: src/a.test.mjs (2 → 1)\n',
    )
  })
  void it('compares a renamed file with its old content', () => {
    const repo = setup()
    const base = repo.git('rev-parse', 'HEAD')
    repo.git('mv', 'src/a.test.mjs', 'src/c.test.mjs')
    writeFileSync(
      join(repo.dir, 'src/c.test.mjs'),
      "it('a', f)\nit('b', f)\n// moved\n",
    )
    repo.git('add', '--all')
    repo.git('commit', '--quiet', '--message', 'test: rename')
    assert.equal(
      cli(repo, '--base', base, '--head', 'HEAD').out,
      'Test changes: 1 flag(s) to answer\n- deleted-test: src/a.test.mjs (renamed to src/c.test.mjs)\n',
    )
    repo.git('mv', 'src/c.test.mjs', 'src/d.test.mjs')
    writeFileSync(
      join(repo.dir, 'src/d.test.mjs'),
      "it('a', f)\nit('b', f)\n// moved\n",
    )
    repo.git('add', '--all')
    repo.git('commit', '--quiet', '--message', 'test: rename again')
    writeFileSync(
      join(repo.dir, 'fixtures/button/a.html'),
      '<button>b</button>\n',
    )
    const result = cli(repo, '--base', base)
    assert.equal(result.code, 1)
    assert.equal(
      result.out,
      'Test changes: 2 flag(s) to answer\n- deleted-test: src/a.test.mjs (renamed to src/d.test.mjs)\n- fixture: fixtures/button/a.html (modified)\n',
    )
  })
  void it('exits 2 with a message on a usage or git error', () => {
    const repo = setup()
    assert.equal(cli(repo).code, 2)
    assert.match(cli(repo).err, /--base is required/)
    const bad = cli(repo, '--base', 'no-such-rev')
    assert.equal(bad.code, 2)
    assert.equal(bad.out, '')
    assert.match(bad.err, /^Error: /)
    assert.equal(testChanges({ root: repo.dir, base: 'no-such-rev' }).code, 2)
  })
  void it('exits 2 when a side that should exist cannot be read', () => {
    const repo = setup()
    symlinkSync('missing', join(repo.dir, 'src/broken.test.mjs'))
    const result = cli(repo, '--base', 'HEAD')
    assert.equal(result.code, 2)
    assert.match(result.err, /^Error: /)
  })
  void it('exits 2 outside a repository', () => {
    const result = spawnSync('node', [script, '--base', 'HEAD'], {
      cwd: '/',
      encoding: 'utf8',
    })
    assert.equal(result.status, 2)
  })
})

describe('syntax-tree counting', () => {
  const two = "it('a', f)\nit('b', f)\nexpect(a)\nexpect(b)\n"
  const one = "it('a', f)\nexpect(a)\n"
  void it('counts after backticks and quotes that text scanners misread', () => {
    for (const [path, head] of [
      ['a.test.mjs', 'const re = /`/\n'],
      ['b.test.mjs', 'const re = /[`\'"]/\n'],
      ['c.test.tsx', 'const el = <code>`</code>\n'],
      ['d.test.mjs', 'const s = `a ${`\\`b\\``} c`\n'],
    ]) {
      assert.deepEqual(
        kinds([modify(path, head + two, head + one)]),
        ['fewer-tests', 'fewer-assertions'],
        path,
      )
    }
  })
  void it('does not count test( text inside a multi-line template literal', () => {
    const text = "const s = `\ntest('x'\n`\nit('a', f)\n"
    assert.deepEqual(kinds([modify('a.test.mjs', text, text)]), [])
    assert.deepEqual(
      kinds([modify('a.test.mjs', text + "it('b', f)\n", text)]),
      ['fewer-tests'],
    )
  })
  void it('counts it.each(rows)(name, fn) as one test', () => {
    assert.deepEqual(
      kinds([
        modify(
          'a.test.mjs',
          "it.each([1])('a', f)\nit('b', f)\n",
          "it.each([1])('a', f)\n",
        ),
      ]),
      ['fewer-tests'],
    )
    assert.deepEqual(
      kinds([modify('a.test.mjs', "it.each([1])('a', f)\n", "it('a', f)\n")]),
      [],
    )
  })
  void it('does not count other members of a variable named it or test', () => {
    assert.deepEqual(
      kinds([
        modify(
          'src/a.mjs',
          'const it = m.values()\nit.next()\nit.next()\n',
          'const it = m.values()\nit.next()\n',
        ),
      ]),
      [],
    )
    assert.deepEqual(
      kinds([
        modify(
          'src/b.mjs',
          'const f = (test) => test.property(p) && test.context(c)\n',
          'const f = (test) => test.property(p)\n',
        ),
      ]),
      [],
    )
  })
})
