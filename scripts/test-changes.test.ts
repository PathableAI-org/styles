/**
 * The tamper flag: its rules over changes, its arguments, and the program run
 * against throwaway repositories.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeFileSystem, NodePath } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import { Git } from '@pathableai/tooling/git'
import { Effect, Layer } from 'effect'

import {
  type Change,
  findFlags,
  formatFlags,
  parseArgs,
  stripComments,
  testChanges,
} from './test-changes.ts'
import { sampleRepo } from './tests/support.mjs'

const script = join(dirname(fileURLToPath(import.meta.url)), 'test-changes.ts')

const change = (
  status: Change['status'],
  path: string,
  before: string | null,
  after: string | null,
  oldPath?: string,
): Change => ({
  status,
  path,
  before,
  after,
  ...(oldPath === undefined ? {} : { oldPath }),
})
const modify = (path: string, before: string, after: string) =>
  change('M', path, before, after)
const kinds = (changes: ReadonlyArray<Change>) =>
  findFlags(changes).pipe(Effect.map((flags) => flags.map((flag) => flag.kind)))

describe('deleted-test', () => {
  it.effect('flags a deleted test file', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([change('D', 'src/a.test.mjs', 'x', null)]),
        ['deleted-test'],
      )
      assert.deepStrictEqual(
        yield* kinds([change('D', 'src/__tests__/a.ts', 'x', null)]),
        ['deleted-test'],
      )
      assert.deepStrictEqual(
        yield* kinds([change('D', 'a/b.feature', 'x', null)]),
        ['deleted-test'],
      )
      assert.deepStrictEqual(
        yield* kinds([change('D', 'a/b.stories.tsx', 'x', null)]),
        ['deleted-test'],
      )
    }),
  )
  it.effect('flags any rename of a test file, whatever the new name', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* findFlags([
          change('R', 'src/a.mjs', 'x', 'x', 'src/a.test.mjs'),
        ]),
        [
          {
            kind: 'deleted-test',
            path: 'src/a.test.mjs',
            detail: '(renamed to src/a.mjs)',
          },
        ],
      )
      assert.deepStrictEqual(
        yield* findFlags([
          change('R', 'src/b.test.mjs', 'x', 'x', 'src/a.test.mjs'),
        ]),
        [
          {
            kind: 'deleted-test',
            path: 'src/a.test.mjs',
            detail: '(renamed to src/b.test.mjs)',
          },
        ],
      )
      assert.deepStrictEqual(
        yield* kinds([modify('src/a.test.mjs', 'x', 'y')]),
        [],
      )
    }),
  )
  it.effect('counts tests and assertions only outside string literals', () =>
    Effect.gen(function* () {
      const code = "it('a', () => { expect(a).toBe(1) })\n"
      const text = `const s = "it('a', () => { expect(a).toBe(1) })"\n`
      const flags = yield* findFlags([modify('a.test.mjs', code, text)])
      assert.deepStrictEqual(
        flags.map((flag) => flag.kind),
        ['fewer-tests', 'fewer-assertions'],
      )
    }),
  )
  it.effect(
    'does not flag a deleted source file or a deleted test-like markdown',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([change('D', 'src/a.mjs', 'x', null)]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([change('D', 'docs/a.test.md', 'x', null)]),
          [],
        )
      }),
  )
})

describe('fewer-tests', () => {
  const two = "it('a', () => {})\ntest('b', () => {})\n"
  it.effect('flags a drop in test cases with the counts', () =>
    Effect.gen(function* () {
      const flags = yield* findFlags([
        modify('a.test.mjs', two, "it('a', () => {})\n"),
      ])
      assert.deepStrictEqual(flags, [
        { kind: 'fewer-tests', path: 'a.test.mjs', detail: '(2 → 1)' },
      ])
    }),
  )
  it.effect('counts each and void it forms', () =>
    Effect.gen(function* () {
      const before = "void it('a', () => {})\nit.each([1])('b', () => {})\n"
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', before, "void it('a', () => {})\n"),
        ]),
        ['fewer-tests'],
      )
    }),
  )
  it.effect('flags fewer Gherkin scenarios', () =>
    Effect.gen(function* () {
      const before = 'Scenario: a\nScenario Outline: b\n'
      assert.deepStrictEqual(
        yield* kinds([modify('a.feature', before, 'Scenario: a\n')]),
        ['fewer-tests'],
      )
    }),
  )
  it.effect('flags a renamed file that loses a test', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          change('R', 'b.test.mjs', two, "it('a', () => {})\n", 'a.test.mjs'),
        ]),
        ['deleted-test', 'fewer-tests'],
      )
    }),
  )
  it.effect(
    'does not flag an equal count, a replaced test or a regexp .test( call',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([modify('a.test.mjs', two, two + 'x.test(y)\n')]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'a.test.mjs',
              two,
              "it('a', () => {})\ntest('c', () => {})\n",
            ),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'a.test.mjs',
              "it('a', () => {})\nx.test(y)\n",
              "it('a', () => {})\n",
            ),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([modify('a.feature', 'Scenario: a\n', 'Scenario: b\n')]),
          [],
        )
      }),
  )
})

describe('comments', () => {
  const two = "it('a', f)\nit('b', f)\n"
  it.effect('counts a commented-out test as removed', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', two, "it('a', f)\n// it('b', f)\n"),
        ]),
        ['fewer-tests'],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', two, "it('a', f)\n/* it('b', f) */\n"),
        ]),
        ['fewer-tests'],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', two, "it('a', f)\n/*\nit('b', f)\n*/\n"),
        ]),
        ['fewer-tests'],
      )
    }),
  )
  it.effect('counts a commented-out assertion as removed', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'a.test.mjs',
            'expect(x).toBe(1)\nexpect(y).toBe(2)\n',
            'expect(x).toBe(1)\n// expect(y).toBe(2)\n',
          ),
        ]),
        ['fewer-assertions'],
      )
    }),
  )
  it.effect('does not take // inside a string as a comment', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'a.test.mjs',
            two,
            "const u = 'http://x'; it('b', f)\nit('a', f)\n",
          ),
        ]),
        [],
      )
      assert.strictEqual(stripComments("a = 'x//y' // c\n"), "a = 'x//y' \n")
    }),
  )
  it.effect(
    'does not flag a skip inside a comment and keeps line numbers',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            change('A', 'a.test.mjs', null, "// it.skip('b', f)\n"),
          ]),
          [],
        )
        assert.deepStrictEqual(
          (yield* findFlags([
            change('A', 'a.test.mjs', null, "/* a\nb */\nit.skip('x', f)\n"),
          ])).map((flag) => flag.line),
          [3],
        )
      }),
  )
})

describe('test-bearing files only', () => {
  it.effect(
    'does not flag runtime code in a file with no tests or expect calls',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            modify('scripts/a.mjs', 'assert.ok(c)\nassert(d)\n', 'x\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([modify('scripts/a.mjs', 'x\n', 'x\nassert.ok(c)\n')]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'scripts/a.mjs',
              'x\n',
              'x\niter.skip(n)\nconst o = { todo: 1 }\n',
            ),
          ]),
          [],
        )
      }),
  )
  it.effect(
    'flags a code file that has tests or expect calls at base or head',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            modify('a.mjs', "it('a', f)\n", "it('a', f)\nit.skip('b', f)\n"),
          ]),
          ['skip'],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('src/contract.mjs', 'expect(a)\nexpect(b)\n', 'expect(a)\n'),
          ]),
          ['fewer-assertions'],
        )
        assert.deepStrictEqual(
          yield* kinds([modify('a.mjs', 'expect(a)\n', 'iter.skip(n)\n')]),
          ['skip', 'fewer-assertions'],
        )
      }),
  )
})

describe('unpaired quotes', () => {
  const two = "it('a', f)\nit('b', f)\nexpect(a)\nexpect(b)\n"
  const one = "it('a', f)\nexpect(a)\n"
  it.effect(
    'counts later tests after a quote in a regex literal or JSX text',
    () =>
      Effect.gen(function* () {
        for (const [path, head] of [
          ['a.test.mjs', "const re = /'/\n"],
          ['b.test.mjs', 'const re = /"/g\n'],
          ['c.test.tsx', "const el = <p>Don't</p>\n"],
        ] as const) {
          assert.deepStrictEqual(
            yield* kinds([modify(path, head + two, head + one)]),
            ['fewer-tests', 'fewer-assertions'],
            path,
          )
        }
      }),
  )
  it.effect(
    'does not treat expect( inside a string as a test-bearing file',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'scripts/a.mjs',
              "const s = 'expect(a)'\n",
              "const s = 'expect(a)'\nassert.ok(c)\n",
            ),
          ]),
          [],
        )
      }),
  )
})

describe('skip', () => {
  it.effect(
    'flags added skip forms with the line number and trimmed line',
    () =>
      Effect.gen(function* () {
        const flags = yield* findFlags([
          modify(
            'a.test.mjs',
            "it('a', () => {})\n",
            "it('a', () => {})\n  it.skip('b', () => {})\n",
          ),
        ])
        assert.deepStrictEqual(flags, [
          {
            kind: 'skip',
            path: 'a.test.mjs',
            line: 2,
            detail: "`it.skip('b', () => {})`",
          },
        ])
      }),
  )
  it.effect('flags only, todo, x-forms and node:test options', () =>
    Effect.gen(function* () {
      for (const line of [
        "it.only('b', f)",
        "it.todo('b')",
        "xit('b', f)",
        "xdescribe('b', f)",
        "xtest('b', f)",
        "it('b', { skip: true }, f)",
        "it('b', { todo: 'later' }, f)",
      ]) {
        assert.deepStrictEqual(
          yield* kinds([modify('a.test.mjs', '', `${line}\n`)]),
          ['skip'],
          line,
        )
      }
    }),
  )
  it.effect('flags a new file and a Gherkin @skip tag', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([change('A', 'a.test.mjs', null, "it.skip('b', f)\n")]),
        ['skip'],
      )
      assert.deepStrictEqual(
        yield* kinds([change('A', 'a.feature', null, '@skip\nScenario: a\n')]),
        ['skip'],
      )
    }),
  )
  it.effect('cuts the detail to 120 characters', () =>
    Effect.gen(function* () {
      const [flag] = yield* findFlags([
        change('A', 'a.test.mjs', null, `it.skip('${'x'.repeat(200)}')\n`),
      ])
      assert.strictEqual(flag?.detail.length, 122)
    }),
  )
  it.effect('does not flag a line that was already there or a near miss', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'a.test.mjs',
            "it.skip('b', f)\n",
            "it.skip('b', f)\nit('c', f)\n",
          ),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'a.test.mjs',
            '',
            'const skipLink = 1\nconst skipped = { skipLink: 1 }\n',
          ),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([
          change('A', 'a.feature', null, 'Scenario: skip the intro\n'),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([change('A', 'a.md', null, 'it.skip(x)\n')]),
        [],
      )
    }),
  )
})

describe('quoted markers', () => {
  it.effect('does not flag a skip written inside a string', () =>
    Effect.gen(function* () {
      for (const line of [
        `const a = "it.skip('b', f)"`,
        "const a = 'it.only(x)'",
        'const a = `xit(1)`',
        "const a = 'say \\'it.skip(x)\\' now'",
      ]) {
        assert.deepStrictEqual(
          yield* kinds([modify('a.test.mjs', '', `${line}\n`)]),
          [],
          line,
        )
      }
    }),
  )
  it.effect('still flags a real call with a string argument', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([modify('a.test.mjs', '', "it.skip('b', f)\n")]),
        ['skip'],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', '', "const a = 'x'; it.skip('b', f)\n"),
        ]),
        ['skip'],
      )
    }),
  )
  it.effect('does not flag a loosened matcher written inside a string', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([modify('a.test.mjs', '', 'const s = "toBeDefined("\n')]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([modify('a.test.mjs', '', "expect(a).toBeTruthy('m')\n")]),
        ['loosened-matcher'],
      )
    }),
  )
  it.effect('does not flag a test-only branch written inside a string', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          change('A', 'a.mjs', null, `const s = 'process.env.VITEST'\n`),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([
          change('A', 'a.mjs', null, `const s = "NODE_ENV === 'test'"\n`),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([
          change(
            'A',
            'a.mjs',
            null,
            "if (process.env.NODE_ENV === 'test') f('x')\n",
          ),
        ]),
        ['test-only-branch'],
      )
    }),
  )
})

describe('fewer-assertions', () => {
  it.effect('flags fewer expect and assert calls', () =>
    Effect.gen(function* () {
      const before = 'expect(a)\nassert(b)\nassert.equal(c, d)\n'
      const flags = yield* findFlags([
        modify('a.test.mjs', before, 'expect(a)\nassert(b)\n'),
      ])
      assert.deepStrictEqual(flags, [
        { kind: 'fewer-assertions', path: 'a.test.mjs', detail: '(3 → 2)' },
      ])
    }),
  )
  it.effect('flags a renamed file with fewer assertions', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          change('R', 'b.test.mjs', 'expect(a)\nexpect(b)\n', '', 'a.test.mjs'),
        ]),
        ['deleted-test', 'fewer-assertions'],
      )
    }),
  )
  it.effect(
    'does not flag equal counts, expect.any alone or a swapped assertion',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'a.mjs',
              'expect(a)\nexpect(b)\n',
              'expect(a)\nassert.equal(b, 1)\n',
            ),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('a.mjs', '', 'expect(a)\nvalue.assertion(1)\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('a.mjs', 'expect(a)\nvalue.assertion(1)\n', 'expect(a)\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('a.mjs', 'expect(a)\nvalue.assert(1)\n', 'expect(a)\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('a.mjs', '', 'expect(a)\nexpect.any(Number)\n'),
          ]),
          ['loosened-matcher'],
        )
      }),
  )
})

describe('loosened-matcher', () => {
  it.effect(
    'flags each loose matcher on an added line of a modified file',
    () =>
      Effect.gen(function* () {
        for (const line of [
          'expect(a).toBeDefined()',
          'expect(a).toBeTruthy()',
          'expect(a).toEqual(expect.any(Object))',
          'expect(a).toEqual(expect.anything())',
          'expect(a.length).toBeGreaterThan(0)',
          'expect(a.length).toBeGreaterThanOrEqual(0)',
          'assert.ok(a)',
        ]) {
          const flags = yield* findFlags([
            modify('a.test.mjs', '', `expect(a)\n${line}\n`),
          ])
          assert.deepStrictEqual(
            flags.map((flag) => flag.kind),
            ['loosened-matcher'],
            line,
          )
          assert.strictEqual(flags[0]?.line, 2)
        }
      }),
  )
  it.effect(
    'does not flag a new file, an unchanged line or a stricter matcher',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            change('A', 'a.test.mjs', null, 'expect(a).toBeDefined()\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'a.test.mjs',
              'expect(a).toBeDefined()\n',
              'expect(a).toBeDefined()\nexpect(b)\n',
            ),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'a.test.mjs',
              '',
              'expect(a)\nexpect(a).toBeGreaterThan(1)\n',
            ),
          ]),
          [],
        )
      }),
  )
})

describe('snapshot and fixture', () => {
  it.effect('flags a modified, deleted or renamed snapshot', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* findFlags([modify('a/__snapshots__/x.txt', 'a', 'b')]),
        [
          {
            kind: 'snapshot',
            path: 'a/__snapshots__/x.txt',
            detail: '(modified)',
          },
        ],
      )
      assert.deepStrictEqual(
        yield* findFlags([change('D', 'a.snap', 'a', null)]),
        [{ kind: 'snapshot', path: 'a.snap', detail: '(deleted)' }],
      )
      assert.deepStrictEqual(
        yield* findFlags([change('R', 'b.snap', 'a', 'a', 'a.snap')]),
        [{ kind: 'snapshot', path: 'b.snap', detail: '(renamed from a.snap)' }],
      )
    }),
  )
  it.effect('flags a snapshot renamed to a non-snapshot path', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* findFlags([change('R', 'b.txt', 'a', 'a', 'a.snap')]),
        [{ kind: 'snapshot', path: 'b.txt', detail: '(renamed from a.snap)' }],
      )
    }),
  )
  it.effect('does not flag a new snapshot', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([change('A', 'a.snap', null, 'a')]),
        [],
      )
    }),
  )
  it.effect('flags a modified, deleted or renamed existing fixture', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* findFlags([modify('fixtures/button/a.html', 'a', 'b')]),
        [
          {
            kind: 'fixture',
            path: 'fixtures/button/a.html',
            detail: '(modified)',
          },
        ],
      )
      assert.deepStrictEqual(
        yield* kinds([change('D', 'fixtures/button/a.html', 'a', null)]),
        ['fixture'],
      )
      assert.deepStrictEqual(
        yield* findFlags([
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
    }),
  )
  it.effect('flags a fixture moved out of fixtures', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* findFlags([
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
    }),
  )
  it.effect(
    'flags every file under fixtures, the workspace code and top-level files included, but not the harness',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([modify('fixtures/checks/a.mjs', 'a', 'b')]),
          ['fixture'],
        )
        assert.deepStrictEqual(
          yield* kinds([modify('fixtures/README.md', 'a', 'b')]),
          ['fixture'],
        )
        assert.deepStrictEqual(
          yield* kinds([change('D', 'fixtures/README.md', 'a', null)]),
          ['fixture'],
        )
        // The harness is code beside the fixtures, not a fixture change.
        assert.notInclude(
          yield* kinds([modify('harness/axe.mjs', 'a', 'b')]),
          'fixture',
        )
      }),
  )
  it.effect('does not flag a new fixture or node_modules', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([change('A', 'fixtures/button/a.html', null, 'a')]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([modify('fixtures/node_modules/a/x.html', 'a', 'b')]),
        [],
      )
    }),
  )
})

describe('test-only-branch', () => {
  it.effect('flags test-environment checks added to source code', () =>
    Effect.gen(function* () {
      for (const line of [
        "if (process.env.NODE_ENV === 'test') return 1",
        'if ("test" !== process.env.NODE_ENV) return 1',
        'if (process.env.VITEST) return 1',
        'if (import.meta.env.VITEST) return 1',
        'if (process.env.JEST_WORKER_ID) return 1',
        'if (process.env.CI) return 1',
      ]) {
        const flags = yield* findFlags([
          modify('src/a.mjs', 'x\n', `x\n${line}\n`),
        ])
        assert.deepStrictEqual(
          flags.map((flag) => flag.kind),
          ['test-only-branch'],
          line,
        )
      }
    }),
  )
  it.effect(
    'does not flag a test file, production checks or a longer name',
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(
          yield* kinds([
            modify('src/a.test.mjs', 'x\n', 'x\nif (process.env.VITEST) 1\n'),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify(
              'src/a.mjs',
              'x\n',
              "x\nif (process.env.NODE_ENV === 'production') 1\n",
            ),
          ]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([
            modify('src/a.mjs', 'x\n', 'x\nconst a = process.env.CIRCLE\n'),
          ]),
          [],
        )
      }),
  )
})

describe('dependency', () => {
  const pkg = (value: unknown) => `${JSON.stringify(value)}\n`
  it.effect('flags a package added to a runtime section', () =>
    Effect.gen(function* () {
      const before = pkg({ dependencies: { a: '1.0.0' } })
      const after = pkg({
        dependencies: { a: '1.0.0', b: '^2.0.0' },
        peerDependencies: { c: '>=3' },
        optionalDependencies: { d: '4' },
        devDependencies: { e: '5' },
      })
      assert.deepStrictEqual(
        (yield* findFlags([
          modify('packages/x/package.json', before, after),
        ])).map((flag) => flag.detail),
        [
          'dependencies b@^2.0.0',
          'optionalDependencies d@4',
          'peerDependencies c@>=3',
        ],
      )
    }),
  )
  it.effect('counts every entry of a new package.json', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          change(
            'A',
            'package.json',
            null,
            pkg({ dependencies: { a: '1', b: '2' } }),
          ),
        ]),
        ['dependency', 'dependency'],
      )
    }),
  )
  it.effect('does not flag a version bump, a devDependency or a removal', () =>
    Effect.gen(function* () {
      const before = pkg({ dependencies: { a: '1.0.0', b: '1' } })
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'package.json',
            before,
            pkg({ dependencies: { a: '2.0.0' }, devDependencies: { z: '1' } }),
          ),
        ]),
        [],
      )
    }),
  )
  it.effect('reports invalid JSON as an error', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        findFlags([modify('package.json', '{}', '{')]),
      )
      assert.strictEqual(error._tag, 'InvalidJsonError')
      assert.match(error.message, /not valid JSON/)
    }),
  )
})

describe('output', () => {
  it.effect('prints none when there are no flags', () =>
    Effect.gen(function* () {
      assert.strictEqual(formatFlags([]), 'Test changes: none')
    }),
  )
  it.effect('orders flags by kind, path and line', () =>
    Effect.gen(function* () {
      const flags = yield* findFlags([
        change('A', 'b.test.mjs', null, "it.skip('a', f)\nit.skip('b', f)\n"),
        change('D', 'a.test.mjs', 'x', null),
        change('A', 'a.test.mjs', null, "it.skip('a', f)\n"),
      ])
      assert.strictEqual(
        formatFlags(flags),
        [
          'Test changes: 4 flag(s) to answer',
          '- deleted-test: a.test.mjs (deleted)',
          "- skip: a.test.mjs:1 `it.skip('a', f)`",
          "- skip: b.test.mjs:1 `it.skip('a', f)`",
          "- skip: b.test.mjs:2 `it.skip('b', f)`",
        ].join('\n'),
      )
    }),
  )
})

describe('parseArgs', () => {
  it.effect('parses base and head', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* parseArgs(['--base', 'main', '--head', 'x']),
        { base: 'main', head: 'x' },
      )
      assert.deepStrictEqual(yield* parseArgs(['--base', 'main']), {
        base: 'main',
        head: '',
      })
    }),
  )
  it.effect(
    'rejects a missing base, a missing value and an unknown option',
    () =>
      Effect.gen(function* () {
        for (const [argv, message] of [
          [[], /--base is required/],
          [['--base'], /needs a value/],
          [['--base', 'a', '--nope'], /Unknown argument/],
        ] as const) {
          const error = yield* Effect.flip(parseArgs(argv))
          assert.strictEqual(error._tag, 'UsageError')
          assert.match(error.message, message)
        }
      }),
  )
})

describe('against a repository', () => {
  // Removed when the test's scope closes.
  const setup = Effect.acquireRelease(
    Effect.sync(() => {
      const repo = sampleRepo()
      repo.commit('test: add', {
        'src/a.test.mjs': "it('a', f)\nit('b', f)\n",
        'src/b.test.mjs': "it('c', f)\nit('d', f)\n",
        'fixtures/button/a.html': '<button>a</button>\n',
      })
      return repo
    }),
    (repo) => Effect.sync(() => repo.remove()),
  )
  const services = Layer.mergeAll(
    Git.layer,
    NodeFileSystem.layer,
    NodePath.layer,
  )
  const cli = (repo: { dir: string }, ...args: Array<string>) => {
    const result = spawnSync('node', [script, ...args], {
      cwd: repo.dir,
      encoding: 'utf8',
    })
    return { code: result.status, out: result.stdout, err: result.stderr }
  }
  it.effect('prints none and exits 0 when nothing changed', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      assert.deepStrictEqual(cli(repo, '--base', 'HEAD'), {
        code: 0,
        out: 'Test changes: none\n',
        err: '',
      })
    }),
  )
  it.effect(
    'compares the working tree, an untracked file included, and leaves the index alone',
    () =>
      Effect.gen(function* () {
        const repo = yield* setup
        writeFileSync(join(repo.dir, 'src/a.test.mjs'), "it('a', f)\n")
        writeFileSync(join(repo.dir, 'src/new.test.mjs'), "it.skip('n', f)\n")
        const before = repo.git('status', '--porcelain')
        const result = cli(repo, '--base', 'HEAD')
        assert.strictEqual(result.code, 1)
        assert.strictEqual(
          result.out,
          [
            'Test changes: 2 flag(s) to answer',
            '- fewer-tests: src/a.test.mjs (2 → 1)',
            "- skip: src/new.test.mjs:1 `it.skip('n', f)`",
            '',
          ].join('\n'),
        )
        assert.strictEqual(repo.git('status', '--porcelain'), before)
        assert.strictEqual(repo.git('diff', '--cached', '--name-only'), '')
      }),
  )
  it.effect('ignores untracked files that are git-ignored', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      repo.commit('chore: ignore', { '.gitignore': 'ignored/\n' })
      mkdirSync(join(repo.dir, 'ignored'))
      writeFileSync(join(repo.dir, 'ignored/x.test.mjs'), "it.skip('n', f)\n")
      assert.strictEqual(cli(repo, '--base', 'HEAD').code, 0)
    }),
  )
  it.effect('compares two commits with --head', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      const base = repo.git('rev-parse', 'HEAD')
      repo.commit('test: weaken', { 'src/a.test.mjs': "it('a', f)\n" })
      writeFileSync(join(repo.dir, 'src/b.test.mjs'), 'dirty\n')
      const result = cli(repo, '--base', base, '--head', 'HEAD')
      assert.strictEqual(result.code, 1)
      assert.strictEqual(
        result.out,
        'Test changes: 1 flag(s) to answer\n- fewer-tests: src/a.test.mjs (2 → 1)\n',
      )
    }),
  )
  it.effect('compares a renamed file with its old content', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      const base = repo.git('rev-parse', 'HEAD')
      repo.git('mv', 'src/a.test.mjs', 'src/c.test.mjs')
      writeFileSync(
        join(repo.dir, 'src/c.test.mjs'),
        "it('a', f)\nit('b', f)\n// moved\n",
      )
      repo.git('add', '--all')
      repo.git('commit', '--quiet', '--message', 'test: rename')
      assert.strictEqual(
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
      assert.strictEqual(result.code, 1)
      assert.strictEqual(
        result.out,
        'Test changes: 2 flag(s) to answer\n- deleted-test: src/a.test.mjs (renamed to src/d.test.mjs)\n- fixture: fixtures/button/a.html (modified)\n',
      )
    }),
  )
  it.effect('exits 2 with a message on a usage or git error', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      assert.strictEqual(cli(repo).code, 2)
      assert.match(cli(repo).err, /--base is required/)
      const bad = cli(repo, '--base', 'no-such-rev')
      assert.strictEqual(bad.code, 2)
      assert.strictEqual(bad.out, '')
      assert.match(bad.err, /^Error: /)
      const inProcess = yield* testChanges({
        root: repo.dir,
        base: 'no-such-rev',
      }).pipe(Effect.provide(services))
      assert.strictEqual(inProcess.code, 2)
    }),
  )
  it.effect('exits 2 when a side that should exist cannot be read', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      symlinkSync('missing', join(repo.dir, 'src/broken.test.mjs'))
      const result = cli(repo, '--base', 'HEAD')
      assert.strictEqual(result.code, 2)
      assert.match(result.err, /^Error: /)
    }),
  )
  it.effect('exits 2 outside a repository', () =>
    Effect.gen(function* () {
      const result = spawnSync('node', [script, '--base', 'HEAD'], {
        cwd: '/',
        encoding: 'utf8',
      })
      assert.strictEqual(result.status, 2)
    }),
  )
})

describe('syntax-tree counting', () => {
  const two = "it('a', f)\nit('b', f)\nexpect(a)\nexpect(b)\n"
  const one = "it('a', f)\nexpect(a)\n"
  it.effect(
    'counts after backticks and quotes that text scanners misread',
    () =>
      Effect.gen(function* () {
        for (const [path, head] of [
          ['a.test.mjs', 'const re = /`/\n'],
          ['b.test.mjs', 'const re = /[`\'"]/\n'],
          ['c.test.tsx', 'const el = <code>`</code>\n'],
          ['d.test.mjs', 'const s = `a ${`\\`b\\``} c`\n'],
        ] as const) {
          assert.deepStrictEqual(
            yield* kinds([modify(path, head + two, head + one)]),
            ['fewer-tests', 'fewer-assertions'],
            path,
          )
        }
      }),
  )
  it.effect(
    'does not count test( text inside a multi-line template literal',
    () =>
      Effect.gen(function* () {
        const text = "const s = `\ntest('x'\n`\nit('a', f)\n"
        assert.deepStrictEqual(
          yield* kinds([modify('a.test.mjs', text, text)]),
          [],
        )
        assert.deepStrictEqual(
          yield* kinds([modify('a.test.mjs', text + "it('b', f)\n", text)]),
          ['fewer-tests'],
        )
      }),
  )
  it.effect('counts it.each(rows)(name, fn) as one test', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'a.test.mjs',
            "it.each([1])('a', f)\nit('b', f)\n",
            "it.each([1])('a', f)\n",
          ),
        ]),
        ['fewer-tests'],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify('a.test.mjs', "it.each([1])('a', f)\n", "it('a', f)\n"),
        ]),
        [],
      )
    }),
  )
  it.effect('does not count other members of a variable named it or test', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'src/a.mjs',
            'const it = m.values()\nit.next()\nit.next()\n',
            'const it = m.values()\nit.next()\n',
          ),
        ]),
        [],
      )
      assert.deepStrictEqual(
        yield* kinds([
          modify(
            'src/b.mjs',
            'const f = (test) => test.property(p) && test.context(c)\n',
            'const f = (test) => test.property(p)\n',
          ),
        ]),
        [],
      )
    }),
  )
})
