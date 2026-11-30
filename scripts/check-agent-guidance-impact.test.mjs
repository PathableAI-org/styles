import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  analyzeChangedPaths,
  formatReport,
  readReactPages,
} from './check-agent-guidance-impact.mjs'

test('suggests review for a public component change', () => {
  const result = analyzeChangedPaths([
    'packages/react/src/components/Button/Button.tsx',
  ])

  assert.equal(result.guidanceChanged, false)
  assert.deepEqual(
    result.impacts.map(({ category }) => category),
    ['public React components or exports'],
  )
  assert.match(formatReport(result), /review suggested/u)
})

test('acknowledges a relevant change accompanied by guidance', () => {
  const result = analyzeChangedPaths([
    'packages/react/src/index.ts',
    'components/entry-point.md',
  ])

  assert.equal(result.guidanceChanged, true)
  assert.match(formatReport(result), /impact acknowledged/u)
})

test('ignores tests and stories', () => {
  const result = analyzeChangedPaths([
    'packages/react/src/components/Button/Button.test.tsx',
    'packages/react/src/stories/components/Button.stories.tsx',
  ])

  assert.deepEqual(result.impacts, [])
})

test('categorizes theme and browser boundary changes', () => {
  const result = analyzeChangedPaths([
    'packages/react/src/theme/tokens.ts',
    'packages/react/src/components/Modal/Modal.tsx',
  ])

  assert.deepEqual(
    result.impacts.map(({ category }) => category),
    [
      'public React components or exports',
      'styling or theming contracts',
      'server, client, or browser-JavaScript boundaries',
    ],
  )
})

test('fails when the git comparison cannot be performed', () => {
  const scriptsDirectory = dirname(fileURLToPath(import.meta.url))
  const result = spawnSync(
    process.execPath,
    [
      resolve(scriptsDirectory, 'check-agent-guidance-impact.mjs'),
      '--base',
      'missing-agent-guidance-base',
      '--head',
      'HEAD',
    ],
    { encoding: 'utf8' },
  )

  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Audit infrastructure failed/u)
})

test('does not count a regenerated component page as a guidance review', () => {
  const result = analyzeChangedPaths([
    'packages/react/src/components/SrOnly/SrOnly.tsx',
    'packages/react/agent-guidance/pathable-react/references/components/SrOnly.md',
  ])

  assert.equal(result.guidanceChanged, false)
  assert.deepEqual(
    result.impacts.map(({ category }) => category),
    ['public React components or exports'],
  )
})

test('counts an edited source page as a guidance update only when it builds React guidance', () => {
  const reactPages = new Set(['sr-only'])
  const covered = analyzeChangedPaths(
    [
      'packages/react/src/components/SrOnly/SrOnly.tsx',
      'components/sr-only.md',
      'packages/react/agent-guidance/pathable-react/references/components/SrOnly.md',
    ],
    { reactPages },
  )
  assert.equal(covered.guidanceChanged, true)

  const stylesOnly = analyzeChangedPaths(
    [
      'packages/react/src/components/ButtonGroup/ButtonGroup.tsx',
      'components/button-group.md',
    ],
    { reactPages },
  )
  assert.equal(stylesOnly.guidanceChanged, false)
  assert.deepEqual(
    stylesOnly.impacts.map(({ category }) => category),
    ['public React components or exports'],
  )

  assert.equal(
    analyzeChangedPaths(['components/README.md'], { reactPages })
      .guidanceChanged,
    false,
  )
})

test('counts the shared guidance sources, never the generated folder', () => {
  for (const path of [
    'packages/react/README.md',
    'components/entry-point.md',
    'components/react/guarantees.md',
  ]) {
    assert.equal(analyzeChangedPaths([path]).guidanceChanged, true, path)
  }
  for (const path of [
    'packages/react/agent-guidance/pathable-react/SKILL.md',
    'packages/react/agent-guidance/pathable-react/references/class-name.md',
  ]) {
    assert.equal(analyzeChangedPaths([path]).guidanceChanged, false, path)
  }
})

test('reads the React pages from the fixture folders with .jsx examples', async () => {
  // text-input is the one folder with React examples today.
  assert.ok((await readReactPages()).has('text-input'))
})
