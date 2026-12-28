import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assert, describe, it } from '@effect/vitest'
import { Effect, Schema } from 'effect'
import {
  addedDirectives,
  blockMessage,
  evaluate,
  ExistingFiles,
} from './no-suppressions.ts'

// Directive text is assembled at runtime so this file does not itself
// contain suppression comments.
const line = (opener: string, directive: string, rest = '') =>
  `${opener} ${directive}${rest ? ` ${rest}` : ''}`
const ESLINT_NEXT = line('//', 'eslint-disable' + '-next-line', 'no-console')
const TS_IGNORE = line('//', '@ts-' + 'ignore')

const hookPath = fileURLToPath(
  new URL('./no-suppressions-hook.ts', import.meta.url),
)

function runProgram(path: string, payload: unknown, cwd?: string) {
  return spawnSync(process.execPath, [path], {
    ...(cwd === undefined ? {} : { cwd }),
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
  })
}

const runHook = (payload: unknown) => runProgram(hookPath, payload)

const decideWith = (
  payload: unknown,
  files: Readonly<Record<string, string>> = {},
) => evaluate(payload).pipe(Effect.provide(ExistingFiles.layerTest(files)))

describe('the directives', () => {
  it('flags each directive when it appears in a comment', () => {
    const cases = [
      ['//', 'eslint-disable'],
      ['/*', 'eslint-disable'],
      ['/**', 'eslint-disable'],
      ['/*', 'stylelint-disable'],
      ['//', 'prettier-ignore'],
      ['#', 'prettier-ignore'],
      ['<!--', 'prettier-ignore'],
      ['<!--', 'markdownlint-disable'],
      ['//', '@ts-ignore'],
      ['//', '@ts-expect-error'],
      ['//', '@ts-nocheck'],
    ] as const
    for (const [opener, directive] of cases) {
      assert.deepStrictEqual(
        addedDirectives('', line(opener, directive)),
        [directive],
        `${opener} ${directive}`,
      )
    }
  })

  it('flags suffixed forms such as -next-line', () => {
    assert.deepStrictEqual(addedDirectives('', ESLINT_NEXT), ['eslint-disable'])
    assert.deepStrictEqual(
      addedDirectives('', line('/*', 'stylelint-disable' + '-line')),
      ['stylelint-disable'],
    )
    assert.deepStrictEqual(
      addedDirectives('', line('<!--', 'markdownlint-disable' + '-next-line')),
      ['markdownlint-disable'],
    )
  })

  it.effect('flags newly added Effect diagnostics comments', () =>
    Effect.gen(function* () {
      const directive = '@effect-' + 'diagnostics'
      const cases = [
        line('//', directive, 'floatingEffect:off'),
        line('/*', directive, '*:off */'),
        line('/**', directive + '-next-line', 'floatingEffect:off */'),
        line('//', directive + '-next-line', 'floatingEffect:off'),
      ]
      for (const comment of cases) {
        assert.deepStrictEqual(
          addedDirectives('', comment),
          [directive],
          comment,
        )
        const edit = yield* decideWith({
          tool_name: 'Edit',
          tool_input: {
            file_path: 'a.ts',
            old_string: 'foo()',
            new_string: `${comment}\nfoo()`,
          },
        })
        assert.deepStrictEqual(
          edit,
          { block: true, directives: [directive] },
          comment,
        )
      }
    }),
  )

  it.effect(
    'flags Effect diagnostics directives anywhere outside Markdown',
    () =>
      Effect.gen(function* () {
        const directive = '@effect-' + 'diagnostics'
        const cases = [
          `/**\n * ${directive} *:off\n */`,
          `/**\n * ${directive}-next-line floatingEffect:off\n */`,
          `const note = '${directive} *:off'`,
        ]
        for (const content of cases) {
          const result = yield* decideWith({
            tool_name: 'Write',
            tool_input: { file_path: 'a.ts', content },
          })
          assert.deepStrictEqual(
            result,
            { block: true, directives: [directive] },
            content,
          )
        }
      }),
  )

  it.effect('keeps the comment rule for Effect directives in Markdown', () =>
    Effect.gen(function* () {
      const directive = '@effect-' + 'diagnostics'
      for (const file_path of ['docs/a.md', 'docs/a.mdx']) {
        const prose = yield* decideWith({
          tool_name: 'Edit',
          tool_input: {
            file_path,
            old_string: 'a',
            new_string: `Never add \`${directive}\` comments.`,
          },
        })
        assert.strictEqual(prose.block, false, file_path)

        const comment = yield* decideWith({
          tool_name: 'Edit',
          tool_input: {
            file_path,
            old_string: 'a',
            new_string: line('//', directive, '*:off'),
          },
        })
        assert.deepStrictEqual(comment, {
          block: true,
          directives: [directive],
        })
      }
    }),
  )

  it('ignores prose that names a directive outside a comment', () => {
    const prose =
      'Never add `eslint-disable`, `@ts-ignore` or `prettier-ignore` comments.'
    assert.deepStrictEqual(addedDirectives('', prose), [])
  })

  it('ignores directives already present before the change', () => {
    assert.deepStrictEqual(
      addedDirectives(`${TS_IGNORE}\nconst a = 1`, `${TS_IGNORE}\nconst a = 2`),
      [],
    )
  })

  it('ignores changes that remove a directive', () => {
    assert.deepStrictEqual(
      addedDirectives(`${ESLINT_NEXT}\nfoo()`, 'foo()'),
      [],
    )
  })

  it('flags a second copy of a directive that already exists', () => {
    assert.deepStrictEqual(
      addedDirectives(TS_IGNORE, `${TS_IGNORE}\n${TS_IGNORE}`),
      ['@ts-ignore'],
    )
  })
})

describe('the tool calls', () => {
  it.effect('Edit compares old_string with new_string', () =>
    Effect.gen(function* () {
      const blocked = yield* decideWith({
        tool_name: 'Edit',
        tool_input: {
          file_path: 'a.ts',
          old_string: 'foo()',
          new_string: `${TS_IGNORE}\nfoo()`,
        },
      })
      assert.deepStrictEqual(blocked, {
        block: true,
        directives: ['@ts-ignore'],
      })

      const allowed = yield* decideWith({
        tool_name: 'Edit',
        tool_input: {
          file_path: 'a.ts',
          old_string: `${TS_IGNORE}\nfoo()`,
          new_string: `${TS_IGNORE}\nbar()`,
        },
      })
      assert.strictEqual(allowed.block, false)
    }),
  )

  it.effect('MultiEdit checks every edit', () =>
    Effect.gen(function* () {
      const result = yield* decideWith({
        tool_name: 'MultiEdit',
        tool_input: {
          file_path: 'a.js',
          edits: [
            { old_string: 'a', new_string: 'b' },
            { old_string: 'c', new_string: `${ESLINT_NEXT}\nc` },
          ],
        },
      })
      assert.deepStrictEqual(result, {
        block: true,
        directives: ['eslint-disable'],
      })
    }),
  )

  it.effect('Write compares against the file on disk', () =>
    Effect.gen(function* () {
      const existing = `${TS_IGNORE}\nconst x = 1\n`
      const files = { 'x.ts': existing }

      const unchanged = yield* decideWith(
        {
          tool_name: 'Write',
          tool_input: {
            file_path: 'x.ts',
            content: `${existing}const y = 2\n`,
          },
        },
        files,
      )
      assert.strictEqual(unchanged.block, false)

      const added = yield* decideWith(
        {
          tool_name: 'Write',
          tool_input: {
            file_path: 'x.ts',
            content: `${existing}${line('//', '@ts-' + 'nocheck')}\n`,
          },
        },
        files,
      )
      assert.deepStrictEqual(added, {
        block: true,
        directives: ['@ts-nocheck'],
      })
    }),
  )

  it.effect('other tools are never blocked', () =>
    Effect.gen(function* () {
      const result = yield* decideWith({
        tool_name: 'Read',
        tool_input: { file_path: 'a.ts' },
      })
      assert.strictEqual(result.block, false)
    }),
  )

  it('block message names the directive and points at the rule', () => {
    const message = blockMessage(['@ts-ignore'], 'src/a.ts')
    assert.match(message, /`@ts-ignore`/)
    assert.match(message, /src\/a\.ts/)
    assert.match(message, /root cause/)
    assert.match(message, /ask a human/)
  })
})

describe('the hook program', () => {
  it('CLI exits 2 with a message when a directive is added', () => {
    const result = runHook({
      tool_name: 'Edit',
      tool_input: {
        file_path: 'a.ts',
        old_string: 'foo()',
        new_string: `${TS_IGNORE}\nfoo()`,
      },
    })
    assert.strictEqual(result.status, 2)
    assert.strictEqual(result.stdout, '')
    assert.strictEqual(
      result.stderr,
      `${blockMessage(['@ts-ignore'], 'a.ts')}\n`,
    )
    assert.match(result.stderr, /Blocked/)
  })

  it('CLI Write compares against the file in its working directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'no-suppressions-write-'))
    try {
      writeFileSync(join(dir, 'x.ts'), `${TS_IGNORE}\n`)
      const result = runProgram(
        hookPath,
        {
          tool_name: 'Write',
          tool_input: { file_path: 'x.ts', content: `${TS_IGNORE}\n` },
        },
        dir,
      )
      assert.strictEqual(result.status, 0)
    } finally {
      rmSync(dir, { force: true, recursive: true })
    }
  })

  it('CLI exits 0 for a clean change', () => {
    const result = runHook({
      tool_name: 'Edit',
      tool_input: { file_path: 'a.ts', old_string: 'a', new_string: 'b' },
    })
    assert.strictEqual(result.status, 0)
    assert.strictEqual(result.stdout, '')
    assert.strictEqual(result.stderr, '')
  })

  it('CLI exits 0 on unreadable input', () => {
    const result = runHook('not json')
    assert.strictEqual(result.status, 0)
    assert.strictEqual(result.stdout, '')
    assert.strictEqual(result.stderr, '')
  })
})

const AskOutput = Schema.fromJsonString(
  Schema.Struct({
    hookSpecificOutput: Schema.Struct({
      hookEventName: Schema.Literal('PreToolUse'),
      permissionDecision: Schema.Literal('ask'),
      permissionDecisionReason: Schema.String,
    }),
  }),
)
const decodeAskOutput = Schema.decodeUnknownSync(AskOutput)

/**
 * Runs a copy of the hook program from a directory where no package, and so no
 * implementation module's import, can be resolved.
 */
function runIsolated(input: unknown, program?: (source: string) => string) {
  const dir = mkdtempSync(join(tmpdir(), 'no-suppressions-hook-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    for (const name of ['hook-entry.ts', 'no-suppressions.ts']) {
      cpSync(
        fileURLToPath(new URL(`./${name}`, import.meta.url)),
        join(dir, name),
      )
    }
    const source = readFileSync(hookPath, 'utf8')
    const script = join(dir, 'no-suppressions-hook.ts')
    writeFileSync(script, program ? program(source) : source)
    return runProgram(script, input, dir)
  } finally {
    rmSync(dir, { force: true, recursive: true })
  }
}

const event = (hook_event_name: string) => ({
  hook_event_name,
  tool_name: 'Edit',
  tool_input: { file_path: 'a.ts', old_string: 'a', new_string: 'b' },
})

describe('the hook program when its modules cannot be loaded', () => {
  it.each([
    ['before a tool call', event('PreToolUse')],
    ['on an unknown event', event('Stop')],
    ['on input that is not JSON', 'not json'],
    ['on JSON null', 'null'],
  ])('asks, and exits 0, %s', (_name, input) => {
    const result = runIsolated(input)
    assert.strictEqual(result.status, 0)
    assert.strictEqual(result.stderr, '')
    const output = decodeAskOutput(result.stdout).hookSpecificOutput
    assert.match(output.permissionDecisionReason, /no-suppressions hook/)
    assert.match(output.permissionDecisionReason, /could not be loaded/)
    assert.match(output.permissionDecisionReason, /pnpm install/)
  })

  it.each(['PostToolUse', 'PostToolUseFailure'])(
    'exits 2 and says to stop on %s',
    (name) => {
      const result = runIsolated(event(name))
      assert.strictEqual(result.status, 2)
      assert.strictEqual(result.stdout, '')
      assert.match(
        result.stderr,
        /^Stop: the no-suppressions hook could not be loaded/,
      )
      assert.match(result.stderr, /pnpm install/)
    },
  )

  it("says a hook's own messages instead of the default ones", () => {
    const withMessages = (source: string) =>
      source.replace(
        "name: 'no-suppressions',",
        "name: 'no-suppressions',\n  messages: { ask: () => 'own ask', stop: () => 'own stop' },",
      )
    const before = runIsolated(event('PreToolUse'), withMessages)
    assert.strictEqual(
      decodeAskOutput(before.stdout).hookSpecificOutput
        .permissionDecisionReason,
      'own ask',
    )
    const after = runIsolated(event('PostToolUse'), withMessages)
    assert.strictEqual(after.stderr, 'own stop')
    assert.strictEqual(after.status, 2)
  })
})
