import { assert, describe, it } from '@effect/vitest'
import { Markdown } from '@pathableai/tooling/markdown'
import { Effect } from 'effect'

import { findProblems, parseRegister } from './deviations.ts'

const PATH = 'packages/styles/src/a/b.scss'
const registerPath = (slug: string) => `packages/styles/deviations/${slug}.md`

const entry = (
  id = 'DEV-001',
  overrides: Record<string, string | undefined> = {},
) => {
  const fields = {
    Component: 'checkbox',
    'Claim family': 'focus-visible',
    Override: PATH,
    'USWDS does': 'x',
    'PathAble changes': 'y',
    Reason: 'z',
    'USWDS version': '3.14.0',
    Upstream: 'u',
    ...overrides,
  }
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `- **${name}:** ${value}`)
  return `## ${id}: Title\n\n${lines.join('\n')}\n`
}

const parse = (text: string) =>
  parseRegister(text).pipe(Effect.provide(Markdown.layer))

interface Options {
  readonly register?: string
  readonly scss?: Record<string, string>
}

const run = ({
  register = `# Intro\n\n${entry()}`,
  scss = { [PATH]: '// USWDS deviation DEV-001\n' },
}: Options = {}) =>
  Effect.map(parse(register), (entries) =>
    findProblems({
      registers: { [registerPath('checkbox')]: entries },
      scss,
      familyIds: ['focus-visible', 'text-contrast'],
      installedVersion: '3.14.0',
    }),
  )

const expectProblem = (options: Options, pattern: RegExp) =>
  Effect.map(run(options), (problems) => {
    assert.isTrue(
      problems.some((problem) => pattern.test(problem)),
      problems.join('\n'),
    )
  })

describe('check-deviations', () => {
  it.effect('parses entries and their fields', () =>
    Effect.gen(function* () {
      const [parsed] = yield* parse(`# Intro\n\n${entry()}`)
      assert.strictEqual(parsed?.id, 'DEV-001')
      assert.strictEqual(parsed?.fields['Claim family'], 'focus-visible')
    }),
  )

  it.effect('passes a register and SCSS that cite each other', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* run(), [])
    }),
  )

  it.effect('fails an entry that lacks a field', () =>
    expectProblem(
      { register: entry('DEV-001', { Reason: undefined }) },
      /lacks the Reason field/u,
    ),
  )

  it.effect('fails an entry with an empty field', () =>
    expectProblem(
      { register: entry('DEV-001', { Upstream: '' }) },
      /Upstream field is empty/u,
    ),
  )

  it.effect('fails an id that is not DEV- and three digits', () =>
    expectProblem(
      {
        register: entry('DEV-1'),
        scss: { [PATH]: '// USWDS deviation DEV-1\n' },
      },
      /not DEV- and three digits/u,
    ),
  )

  it.effect('fails a repeated id', () =>
    expectProblem({ register: `${entry()}\n${entry()}` }, /the id repeats/u),
  )

  it.effect('fails a claim family that is not a family id', () =>
    expectProblem(
      { register: entry('DEV-001', { 'Claim family': 'sparkle' }) },
      /not a claim family id/u,
    ),
  )

  it.effect('fails an override file that does not exist', () =>
    expectProblem(
      {
        register: entry('DEV-001', { Override: 'packages/styles/src/no.scss' }),
      },
      /does not exist/u,
    ),
  )

  it.effect('fails an override file that does not cite the id', () =>
    expectProblem(
      {
        scss: {
          [PATH]: '// nothing\n',
          'packages/styles/src/c.scss': '// USWDS deviation DEV-001\n',
        },
      },
      /does not cite DEV-001/u,
    ),
  )

  it.effect('fails SCSS that cites an id the register lacks', () =>
    expectProblem(
      {
        scss: {
          [PATH]: '// USWDS deviation DEV-001\n',
          'packages/styles/src/c.scss': '// USWDS deviation DEV-002\n',
        },
      },
      /cites DEV-002, which the register lacks/u,
    ),
  )

  it.effect('fails an entry that no SCSS file cites', () =>
    expectProblem(
      { scss: { [PATH]: '// nothing\n' } },
      /no SCSS file cites it/u,
    ),
  )

  it.effect('fails a USWDS version that differs from the installed one', () =>
    expectProblem(
      { register: entry('DEV-001', { 'USWDS version': '3.13.0' }) },
      /differs from the installed 3\.14\.0/u,
    ),
  )

  for (const [name, open, close] of [
    ['a code block', '```md', '```'],
    ['a comment', '<!--', '-->'],
  ] as const) {
    it.effect(`fails an entry heading inside ${name}`, () =>
      expectProblem(
        { register: `${entry()}\n${open}\n## DEV-002: Draft\n${close}\n` },
        /DEV-002: lacks the Component field/u,
      ),
    )

    it.effect(`reads an entry's fields inside ${name}`, () =>
      Effect.gen(function* () {
        const [parsed] = yield* parse(
          `## DEV-001: Title\n${open}\n- **Reason:** one\n  two\n${close}\n`,
        )
        assert.deepStrictEqual(parsed?.fields, { Reason: 'one two' })
      }),
    )
  }

  it.effect('joins the indented lines that directly follow a bullet', () =>
    Effect.gen(function* () {
      const [parsed] = yield* parse(
        '## DEV-001: Title\n\n- **Reason:** one\n  two\n  - three\n\n  four\n- **Upstream:**\n  five\n',
      )
      assert.deepStrictEqual(parsed?.fields, {
        Reason: 'one two - three',
        Upstream: 'five',
      })
    }),
  )
})
