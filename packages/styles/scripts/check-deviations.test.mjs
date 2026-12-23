import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { findProblems, parseRegister } from './check-deviations.mjs'

const PATH = 'packages/styles/src/a/b.scss'
const registerPath = (slug) => `packages/styles/deviations/${slug}.md`

const entry = (id = 'DEV-001', overrides = {}) => {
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

const run = ({
  register = `# Intro\n\n${entry()}`,
  registers = { [registerPath('checkbox')]: register },
  scss = { [PATH]: '// USWDS deviation DEV-001\n' },
} = {}) =>
  findProblems({
    registers,
    scss,
    familyIds: ['focus-visible', 'text-contrast'],
    installedVersion: '3.14.0',
  })

const expectProblem = (options, pattern) => {
  const problems = run(options)
  assert.ok(
    problems.some((problem) => pattern.test(problem)),
    problems.join('\n'),
  )
}

describe('check-deviations', () => {
  it('parses entries and their fields', () => {
    const [parsed] = parseRegister(`# Intro\n\n${entry()}`)
    assert.equal(parsed.id, 'DEV-001')
    assert.equal(parsed.fields['Claim family'], 'focus-visible')
  })

  it('passes a register and SCSS that cite each other', () => {
    assert.deepEqual(run(), [])
  })

  it('fails an entry that lacks a field', () => {
    expectProblem(
      { register: entry('DEV-001', { Reason: undefined }) },
      /lacks the Reason field/u,
    )
  })

  it('fails an entry with an empty field', () => {
    expectProblem(
      { register: entry('DEV-001', { Upstream: '' }) },
      /Upstream field is empty/u,
    )
  })

  it('fails an id that is not DEV- and three digits', () => {
    expectProblem(
      {
        register: entry('DEV-1'),
        scss: { [PATH]: '// USWDS deviation DEV-1\n' },
      },
      /not DEV- and three digits/u,
    )
  })

  it('fails a repeated id', () => {
    expectProblem({ register: `${entry()}\n${entry()}` }, /the id repeats/u)
  })

  it('fails a claim family that is not a family id', () => {
    expectProblem(
      { register: entry('DEV-001', { 'Claim family': 'sparkle' }) },
      /not a claim family id/u,
    )
  })

  it('fails an override file that does not exist', () => {
    expectProblem(
      {
        register: entry('DEV-001', { Override: 'packages/styles/src/no.scss' }),
      },
      /does not exist/u,
    )
  })

  it('fails an override file that does not cite the id', () => {
    expectProblem(
      {
        scss: {
          [PATH]: '// nothing\n',
          'packages/styles/src/c.scss': '// USWDS deviation DEV-001\n',
        },
      },
      /does not cite DEV-001/u,
    )
  })

  it('fails SCSS that cites an id the register lacks', () => {
    expectProblem(
      {
        scss: {
          [PATH]: '// USWDS deviation DEV-001\n',
          'packages/styles/src/c.scss': '// USWDS deviation DEV-002\n',
        },
      },
      /cites DEV-002, which the register lacks/u,
    )
  })

  it('fails an entry that no SCSS file cites', () => {
    expectProblem(
      { scss: { [PATH]: '// nothing\n' } },
      /no SCSS file cites it/u,
    )
  })

  it('fails a USWDS version that differs from the installed one', () => {
    expectProblem(
      { register: entry('DEV-001', { 'USWDS version': '3.13.0' }) },
      /differs from the installed 3\.14\.0/u,
    )
  })
})
