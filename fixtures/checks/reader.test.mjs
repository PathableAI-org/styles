/**
 * The reader's tests: scratch folders, never the real fixtures.
 */

import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import { readFixtures } from './reader.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'fixtures-reader-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

function scratchDir(name, files) {
  const dir = join(scratch, name)
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true })
    if (content !== null) writeFileSync(join(dir, path), content)
  }
  return dir
}

test('a clean folder gives its records, html byte for byte and source whole', () => {
  const withDescription =
    '  <!-- description: Says  hello\n   to all. -->\n\n  <p>Hi</p>\n  '
  const dir = scratchDir('clean', {
    'thing/default.html': '\n<p>Plain</p>\n\n',
    'thing/default.jsx': ';<p>Plain</p>\n',
    'thing/no-actions.html': withDescription,
    'other/default.html': '<b>Other</b>',
    '.hidden/default.html': '<i>skipped</i>',
    'node_modules/pkg/default.html': '<i>skipped</i>',
    'checks/default.html': '<i>skipped</i>',
    'thing/.DS_Store': 'ignored',
  })
  const records = readFixtures(dir)
  assert.deepEqual(
    records.map(({ folder }) => folder),
    ['other', 'thing'],
  )
  const thing = records[1]
  assert.deepEqual([...thing.fixtures.keys()], ['default', 'no-actions'])
  assert.deepEqual(thing.fixtures.get('default'), {
    file: 'thing/default.html',
    description: undefined,
    html: '\n<p>Plain</p>\n\n',
    source: '\n<p>Plain</p>\n\n',
  })
  assert.deepEqual(thing.fixtures.get('no-actions'), {
    file: 'thing/no-actions.html',
    description: 'Says hello to all.',
    html: '\n  <p>Hi</p>\n  ',
    source: withDescription,
  })
  assert.deepEqual(
    [...thing.examples],
    [['default', { file: 'thing/default.jsx', source: ';<p>Plain</p>\n' }]],
  )
})

test('the folders option limits the read; a missing folder is a problem', () => {
  const dir = scratchDir('limited', {
    'a/default.html': '<p>A</p>',
    'b/default.html': '<p>B</p>',
  })
  assert.deepEqual(
    readFixtures(dir, { folders: ['b'] }).map(({ folder }) => folder),
    ['b'],
  )
  assert.throws(
    () => readFixtures(dir, { folders: ['a', 'nope'] }),
    /^Error: Cannot read 1 fixture\(s\):\n {2}nope\/: no such folder under fixtures\/$/u,
  )
})

test('one error names every problem across folders', () => {
  const dir = scratchDir('broken', {
    'one/Bad_Name.html': '<p>x</p>',
    'one/default.html': '<p>x</p>',
    'one/notes.txt': 'stray',
    'one/dense/compact.html': '<p>x</p>',
    'one/orphan.jsx': ';<p />',
    'two/default.html': '<!-- description: never closed\n<p>x</p>',
    'two/late.html': '<p>x</p>\n<!-- description: too late -->\n',
    'two/ok.html': '<!-- description: fine -->\n<p>x</p>',
  })
  let error
  try {
    readFixtures(dir)
  } catch (thrown) {
    error = thrown
  }
  assert.ok(error instanceof Error)
  const lines = error.message.split('\n')
  assert.equal(lines[0], 'Cannot read 6 fixture(s):')
  const body = lines.slice(1).join('\n')
  for (const expected of [
    /one\/Bad_Name\.html: a fixture file name must be a kebab-case state name/u,
    /one\/dense\/: component folders hold only .* not subfolders/u,
    /one\/notes\.txt: component folders hold only .* would not be checked/u,
    /one\/orphan\.jsx: no matching orphan\.html fixture beside it/u,
    /two\/default\.html: the description comment is not closed/u,
    /two\/late\.html: a description comment must come first in the file/u,
  ])
    assert.match(body, expected)
  assert.equal(lines.length, 7)
})

test('fixture file names must be kebab-case state names', () => {
  const read = (name) =>
    readFixtures(scratchDir(`name-${name}`, { [`thing/${name}`]: '<p>x</p>' }))
  for (const name of [
    'flat.html',
    'no-actions.html',
    'state2.html',
    'a-b2-c.html',
  ])
    assert.equal(read(name)[0].fixtures.size, 1, name)
  for (const name of [
    'Flat.html',
    'no_actions.html',
    'no--actions.html',
    '-flat.html',
    'flat-.html',
    '2flat.html',
    'flat state.html',
  ])
    assert.throws(
      () => read(name),
      /a fixture file name must be a kebab-case state name, such as no-actions\.html/u,
      name,
    )
  assert.throws(
    () => read('No_Actions.html'),
    /thing\/No_Actions\.html: a fixture file name must be/u,
  )
})

test('component folders hold only .html fixtures and .jsx examples, not subfolders or other files', () => {
  const dir = scratchDir('entries', {
    'thing/flat.html': '<p>x</p>',
    'thing/.DS_Store': 'ignored',
    'thing/disabled.htm': '<p>x</p>',
    'thing/Flat.HTML': '<p>x</p>',
    'thing/dense/compact.html': '<p>x</p>',
  })
  let error
  try {
    readFixtures(dir)
  } catch (thrown) {
    error = thrown
  }
  const lines = error.message.split('\n')
  assert.equal(lines[0], 'Cannot read 3 fixture(s):')
  assert.match(lines[1], /thing\/Flat\.HTML: component folders hold only/u)
  assert.match(
    lines[2],
    /thing\/dense\/: component folders hold only .* not subfolders/u,
  )
  assert.match(lines[3], /thing\/disabled\.htm: component folders hold only/u)
})

test('example file names must be kebab-case state names', () => {
  const dir = scratchDir('example-names', {
    'thing/default.html': '<p>x</p>',
    'thing/No_Actions.jsx': ';<p />',
  })
  assert.throws(
    () => readFixtures(dir),
    /thing\/No_Actions\.jsx: a React example file name must be a kebab-case state name/u,
  )
})

test('example file names are kebab-case states ending in .jsx; others are not examples', () => {
  const read = (name) =>
    readFixtures(
      scratchDir(`example-${name}`, {
        'thing/no-actions.html': '<p>x</p>',
        [`thing/${name}`]: ';<p />',
      }),
    )
  assert.equal(read('no-actions.jsx')[0].examples.size, 1)
  for (const name of ['NoActions.jsx', 'default.tsx'])
    assert.throws(() => read(name), /thing\/[A-Za-z]+\.(jsx|tsx): /u, name)
  // A bad example name with an .html beside it: only the name rule can say so.
  const paired = scratchDir('example-name-paired', {
    'thing/NoActions.html': '<p>x</p>',
    'thing/NoActions.jsx': ';<p />',
  })
  assert.throws(
    () => readFixtures(paired),
    (error) => {
      const lines = error.message.split('\n')
      assert.ok(
        lines.includes(
          '  thing/NoActions.jsx: a React example file name must be a kebab-case state name, such as no-actions.jsx',
        ),
        error.message,
      )
      assert.doesNotMatch(error.message, /no matching/u)
      return true
    },
  )
  // A .tsx is not an example: it is a stray file.
  const stray = scratchDir('example-name-tsx', {
    'thing/default.html': '<p>x</p>',
    'thing/default.tsx': ';<p />',
  })
  assert.throws(
    () => readFixtures(stray),
    (error) => {
      const lines = error.message.split('\n')
      assert.ok(
        lines.includes(
          '  thing/default.tsx: component folders hold only <state>.html fixtures and <state>.jsx React examples; this file would not be checked',
        ),
        error.message,
      )
      assert.doesNotMatch(error.message, /React example file name/u)
      return true
    },
  )
})

test('an example needs a matching HTML fixture beside it', () => {
  const dir = scratchDir('pairing', {
    'thing/default.html': '<p>x</p>',
    'thing/default.jsx': ';<p />',
    'thing/small.jsx': ';<p />',
  })
  assert.throws(
    () => readFixtures(dir),
    /thing\/small\.jsx: no matching small\.html fixture beside it/u,
  )
})
