import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  checkFeature,
  checkRegistry,
  repositoryFeaturePaths,
} from './check.mjs'
import { lintFeature } from '@pathableai/behaviour-specification'
import { parameterTypes, registry } from './registry.mjs'
import { defineTarget } from './target.mjs'

const CHECK = fileURLToPath(new URL('./check.mjs', import.meta.url))

const target = defineTarget({
  name: 'synthetic',
  package: '@pathableai/behaviour-harness',
  modules: ['packages/behaviour-harness/reference/accordion.mjs'],
  examples: { Basic: async () => {} },
})
const options = { registry, parameterTypes, targets: [target] }

const feature = (steps, { tag = '@target:synthetic', background = '' } = {}) =>
  `${tag}\nFeature: F\n${background}  Scenario: S\n${steps
    .map((s) => `    ${s}\n`)
    .join('')}`

const messages = (problems) => problems.map((p) => p.message).join('\n')

test('a clean feature passes every check', () => {
  const text = feature(['Given the "Basic" example', 'When I press Tab'])
  assert.deepEqual(checkFeature(text, 'a.feature', options), [])
})

test('V-001: an undefined step fails', () => {
  const problems = checkFeature(
    feature(['Given the "Basic" example', 'When I juggle']),
    'a.feature',
    options,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /undefined step "I juggle"/)
  assert.equal(problems[0].line, 5)
})

test('steps in a Background are checked', () => {
  const text = feature(['Given the "Basic" example'], {
    background: '  Background:\n    Given nonsense\n',
  })
  assert.match(
    messages(checkFeature(text, 'a.feature', options)),
    /undefined step "nonsense"/,
  )
})

test('an ambiguous step fails', () => {
  const ambiguous = [
    { pattern: 'I press {word}', meaning: 'x' },
    { pattern: 'I press {key}', meaning: 'y' },
  ]
  const problems = checkFeature(feature(['When I press Tab']), 'a.feature', {
    ...options,
    registry: ambiguous,
  })
  assert.match(messages(problems), /ambiguous step "I press Tab"/)
})

test('V-004: each lint rule fails on a planted file', () => {
  const cases = {
    'two Features': 'Feature: A\n  Scenario: S\n    Given x\nFeature: B\n',
    'no Feature': '# nothing\n',
    'a Scenario Outline':
      'Feature: A\n  Scenario Outline: S\n    Given <x>\n    Examples:\n      | x |\n      | 1 |\n',
    'a data table': 'Feature: A\n  Scenario: S\n    Given x\n      | a | b |\n',
    'a parse error':
      'Feature: A\n  Scenario: S\n    Given x\n"""\nunterminated\n',
  }
  for (const [name, text] of Object.entries(cases)) {
    assert.notEqual(lintFeature(text, 'p.feature').problems.length, 0, name)
  }
  assert.match(
    messages(lintFeature(cases['a Scenario Outline'], 'p.feature').problems),
    /Scenario Outline/,
  )
  assert.match(
    messages(lintFeature(cases['a data table'], 'p.feature').problems),
    /data table/,
  )
})

test('V-001: an undefined step inside a Rule is reported with its line', () => {
  const text =
    '@target:synthetic\nFeature: F\n  Rule: R\n    Scenario: S\n      Given the "Basic" example\n      When I juggle\n'
  const problems = checkFeature(text, 'a.feature', options)
  assert.match(messages(problems), /undefined step "I juggle"/)
  assert.equal(problems[0].line, 6)
})

test('V-004: a Scenario Outline and a data table inside a Rule are reported', () => {
  const outline =
    'Feature: A\n  Rule: R\n    Scenario Outline: S\n      Given <x>\n      Examples:\n        | x |\n        | 1 |\n'
  assert.match(
    messages(lintFeature(outline, 'p.feature').problems),
    /Scenario Outline/,
  )
  const table =
    'Feature: A\n  Rule: R\n    Scenario: S\n      Given x\n        | a | b |\n'
  assert.match(messages(lintFeature(table, 'p.feature').problems), /data table/)
})

test('V-004: a Scenario Outline or Template without Examples is reported', () => {
  for (const keyword of ['Scenario Outline', 'Scenario Template']) {
    const text = `Feature: A\n  ${keyword}: S\n    Given x\n`
    const problems = lintFeature(text, 'p.feature').problems
    assert.equal(problems.length, 1, keyword)
    assert.equal(problems[0].line, 2, keyword)
  }
})

test('V-004: a clean feature with a Rule, Background and doc string passes lint', () => {
  const text =
    'Feature: A\n  Background:\n    Given x\n  Rule: R\n    Scenario: S\n      Given y\n        """\n        text\n        """\n'
  assert.deepEqual(lintFeature(text, 'c.feature').problems, [])
})

test('V-003: an example a target lacks fails the contract check', () => {
  const problems = checkFeature(
    feature(['Given the "Missing" example']),
    'a.feature',
    options,
  )
  assert.equal(problems.length, 1)
  assert.match(
    problems[0].message,
    /"Missing" is not provided by the target "synthetic"/,
  )
  assert.equal(problems[0].line, 4)
})

test('V-003: an unknown target and no target fail', () => {
  const steps = ['Given the "Basic" example']
  assert.match(
    messages(
      checkFeature(
        feature(steps, { tag: '@target:nope' }),
        'a.feature',
        options,
      ),
    ),
    /names no declared target/,
  )
  assert.match(
    messages(checkFeature(feature(steps, { tag: '' }), 'a.feature', options)),
    /declares no @target/,
  )
})

test('defineTarget rejects a bad shape', () => {
  assert.throws(() => defineTarget({ name: '', examples: {} }))
  assert.throws(() => defineTarget({ name: 'x' }))
  assert.throws(() => defineTarget({ name: 'x', examples: { a: 1 } }))
})

test('defineTarget takes only a positive whole number of shards', () => {
  const base = {
    name: 'synthetic',
    package: '@pathableai/behaviour-harness',
    modules: ['packages/behaviour-harness/reference/accordion.mjs'],
    examples: { A: async () => {} },
  }
  assert.doesNotThrow(() => defineTarget(base))
  for (const shards of [1, 2, 7]) {
    assert.equal(defineTarget({ ...base, shards }).shards, shards)
  }
  for (const shards of [0, -1, 1.5, '2', null, Number.NaN, Infinity]) {
    assert.throws(
      () => defineTarget({ ...base, shards }),
      /shards of the target "synthetic" must be a positive whole number/u,
    )
  }
})

test('defineTarget rejects shards on the reference target', () => {
  const base = { name: 'reference', examples: { A: async () => {} } }
  assert.throws(
    () => defineTarget({ ...base, shards: 1 }),
    /"reference" must not declare shards/u,
  )
})

test('defineTarget takes only a boolean configurable', () => {
  const base = { name: 'reference', examples: { A: async () => {} } }
  for (const configurable of [true, false]) {
    assert.equal(
      defineTarget({ ...base, configurable }).configurable,
      configurable,
    )
  }
  for (const configurable of ['true', 1, 0, null]) {
    assert.throws(
      () => defineTarget({ ...base, configurable }),
      /configurable .* must be a boolean/u,
    )
  }
})

test('defineTarget rejects maxOpen on a target that is not configurable', () => {
  const base = {
    name: 'reference',
    examples: { A: async () => {} },
    maxOpen: { A: 1 },
  }
  assert.throws(() => defineTarget(base), /is not configurable/u)
  assert.throws(
    () => defineTarget({ ...base, configurable: false }),
    /is not configurable/u,
  )
  assert.doesNotThrow(() => defineTarget({ ...base, configurable: true }))
})

test('the real registry and definitions pass', () => {
  assert.deepEqual(checkRegistry(), [])
})

test('V-002: registry and definitions that disagree fail', () => {
  const fn = async () => {}
  const reg = (...entries) =>
    entries.map(([pattern, meaning]) => ({ pattern, meaning }))
  assert.match(
    messages(checkRegistry(reg(['I act', 'm']), {}, [])),
    /"I act" has no definition/,
  )
  assert.match(
    messages(checkRegistry([], { 'I act': fn }, [])),
    /definition "I act" has no registry entry/,
  )
  assert.match(
    messages(checkRegistry(reg(['I act', ' ']), { 'I act': fn }, [])),
    /"I act" has no meaning/,
  )
  assert.match(
    messages(
      checkRegistry(reg(['I act', 'm'], ['I act', 'm']), { 'I act': fn }, []),
    ),
    /"I act" is listed twice/,
  )
  assert.match(
    messages(checkRegistry(reg(['I {nosuch}', 'm']), { 'I {nosuch}': fn }, [])),
    /"I \{nosuch\}" is not a valid Cucumber expression/,
  )
  assert.match(
    messages(checkRegistry([], {}, [{ name: 't', regexp: /x/, meaning: '' }])),
    /parameter type "t" has no meaning/,
  )
})

test('CLI: a bad feature exits 1 and names file:line', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bh-')), 'bad.feature')
  writeFileSync(file, feature(['Given the "Basic" example', 'When I juggle']))
  const result = spawnSync('node', [CHECK, file], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, new RegExp(`${file}:5: undefined step`))
})

test('CLI: no arguments checks only the registry and exits 0', () => {
  assert.equal(spawnSync('node', [CHECK]).status, 0)
})

const invariant = (steps) =>
  `@target:synthetic\nFeature: F\n  @invariant\n  Scenario: I\n${steps
    .map((s) => `    ${s}\n`)
    .join('')}`

test('an @invariant scenario of assertions, after a first Given, passes', () => {
  const text = invariant([
    'Given the "Basic" example',
    'Then at most one panel is expanded',
    'And every panel is visible exactly when its button is expanded',
  ])
  assert.deepEqual(checkFeature(text, 'a.feature', options), [])
})

test('an @invariant scenario that acts fails', () => {
  const problems = checkFeature(
    invariant(['When I press Tab', 'Then at most one panel is expanded']),
    'a.feature',
    options,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /uses the action step "I press Tab"/)
  assert.equal(problems[0].line, 5)
})

test('an @invariant scenario that names its example after its first step fails', () => {
  const problems = checkFeature(
    invariant([
      'Then at most one panel is expanded',
      'Given the "Basic" example',
    ]),
    'a.feature',
    options,
  )
  assert.equal(problems.length, 1)
  assert.match(
    problems[0].message,
    /may name its example only in its first step/,
  )
})

test('a registry entry with no kind fails', () => {
  const problems = checkRegistry(
    [{ pattern: 'I press {key}', meaning: 'Presses.' }],
    { 'I press {key}': async () => {} },
    parameterTypes,
  )
  assert.match(messages(problems), /"I press \{key\}" has no kind/)
})

test('an @invariant scenario under a Background with steps fails', () => {
  const text = `@target:synthetic\nFeature: F\n  Background:\n    Given the "Basic" example\n  @invariant\n  Scenario: I\n    Then at most one panel is expanded\n`
  const problems = checkFeature(text, 'a.feature', options)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /sits under a Background with steps/)
})

test('check discovery finds the accordion behaviour specification', () => {
  const names = repositoryFeaturePaths().map((path) => basename(path))
  assert.ok(names.includes('accordion.feature'))
})

test('an @invariant scenario that names its example at a narrow viewport fails', () => {
  const problems = checkFeature(
    invariant([
      'Given the "Basic" example at a narrow viewport',
      'Then at most one panel is expanded',
    ]),
    'a.feature',
    options,
  )
  assert.equal(problems.length, 1)
  assert.match(
    problems[0].message,
    /an invariant holds at every width its example is walked, so it may name its example only with `the \{example\} example`/,
  )
  assert.equal(problems[0].line, 5)
})

test('a plain scenario may name its example at a narrow viewport', () => {
  const text = feature(['Given the "Basic" example at a narrow viewport'])
  assert.deepEqual(checkFeature(text, 'a.feature', options), [])
})

const walkKeysProblems = (tags) =>
  checkFeature(
    feature(['Given the "Basic" example'], {
      tag: `@target:synthetic\n${tags}`,
    }),
    'a.feature',
    options,
  )

test('a @walk-keys tag may add keys the walks do not press', () => {
  assert.deepEqual(
    walkKeysProblems('@walk-keys:ArrowDown,Shift+PageUp,Home'),
    [],
  )
})

// The walk merges these: see `walkKeys` and `addedKeys`.
for (const [how, tags] of [
  ['Escape', '@walk-keys:Escape'],
  ['a duplicate', '@walk-keys:End,End'],
  ['a second tag', '@walk-keys:End @walk-keys:Home'],
]) {
  test(`a @walk-keys tag with ${how} passes`, () => {
    assert.deepEqual(walkKeysProblems(tags), [])
  })
}

for (const [how, tags, message] of [
  ['an unknown key', '@walk-keys:ArrowDwn', /"ArrowDwn", which is not a key/],
  ['part of a key', '@walk-keys:Arrow', /"Arrow", which is not a key/],
  ['no key', '@walk-keys', /"", which is not a key/],
  ['Enter', '@walk-keys:Enter', /"Enter", which every walk presses/],
  ['Space', '@walk-keys:Space', /"Space", which every walk presses/],
  ['Tab', '@walk-keys:Tab', /"Tab", which every walk presses/],
  [
    'Shift+Tab',
    '@walk-keys:Shift+Tab',
    /"Shift\+Tab", which every walk presses/,
  ],
]) {
  test(`a @walk-keys tag with ${how} fails`, () => {
    const problems = walkKeysProblems(tags)
    assert.equal(problems.length, 1)
    assert.match(problems[0].message, message)
    assert.equal(problems[0].line, 2)
  })
}
