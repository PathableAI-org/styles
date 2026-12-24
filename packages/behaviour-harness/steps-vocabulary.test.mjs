import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRunner } from './runner.mjs'

const { match } = createRunner()

const valuesOf = (found) => found.args.map((arg) => arg.getValue(null))

test('the Escape key matches exactly one registry entry', () => {
  assert.equal(match('I press Escape').pattern, 'I press {key}')
  const named = match('I press Escape on the "Section 1" button')
  assert.equal(named.pattern, 'I press {key} on the {string} button')
  assert.deepEqual(valuesOf(named), ['Escape', 'Section 1'])
})

test('focus containment matches exactly one entry for each container', () => {
  for (const role of ['dialog', 'navigation', 'group', 'grid']) {
    const found = match(`focus is inside the "Settings" ${role}`)
    assert.equal(found.pattern, 'focus is inside the {string} {container}')
    assert.deepEqual(valuesOf(found), ['Settings', role])
  }
})

test('focus containment matches no entry for another container', () => {
  assert.throws(
    () => match('focus is inside the "Settings" region'),
    /matches 0 registry entries/u,
  )
})

test('each arrow key, Home and End match exactly one entry for each key step', () => {
  for (const key of [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
  ]) {
    const bare = match(`I press ${key}`)
    assert.equal(bare.pattern, 'I press {key}')
    assert.deepEqual(valuesOf(bare), [key])
    const named = match(`I press ${key} on the "1" button`)
    assert.equal(named.pattern, 'I press {key} on the {string} button')
    assert.deepEqual(valuesOf(named), [key, '1'])
  }
})

test('each tab stop assertion matches exactly one entry for each container', () => {
  for (const role of ['dialog', 'navigation', 'group', 'grid']) {
    const one = match(`the "Dates" ${role} has one tab stop`)
    assert.equal(one.pattern, 'the {string} {container} has one tab stop')
    assert.deepEqual(valuesOf(one), ['Dates', role])
    const named = match(`the tab stop of the "Dates" ${role} is the "1" button`)
    assert.equal(
      named.pattern,
      'the tab stop of the {string} {container} is the {string} button',
    )
    assert.deepEqual(valuesOf(named), ['Dates', role, '1'])
  }
})

test('the tab stop assertions match no entry for another container', () => {
  for (const text of [
    'the "Dates" region has one tab stop',
    'the tab stop of the "Dates" region is the "1" button',
    'focus is inside the "Dates" gridcell',
  ]) {
    assert.throws(() => match(text), /matches 0 registry entries/u)
  }
})

test('each pressed-state step matches exactly one registry entry', () => {
  for (const pattern of [
    'the {string} button is pressed',
    'the {string} button is not pressed',
  ]) {
    const found = match(pattern.replace('{string}', '"Bold"'))
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), ['Bold'])
  }
  assert.equal(
    match('every toggle button is pressed or not pressed').pattern,
    'every toggle button is pressed or not pressed',
  )
})

test('each sort step matches exactly one registry entry', () => {
  for (const pattern of [
    'the {string} column is sorted ascending',
    'the {string} column is sorted descending',
    'the {string} column is not sorted',
  ]) {
    const found = match(pattern.replace('{string}', '"Name"'))
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), ['Name'])
  }
  const cells = match('the cells of the "Age" column read "25, 30, 41"')
  assert.equal(cells.pattern, 'the cells of the {string} column read {string}')
  assert.deepEqual(valuesOf(cells), ['Age', '25, 30, 41'])
  for (const pattern of [
    'at most one column of each table is sorted',
    "every column header's sort state is ascending, descending or none",
  ]) {
    assert.equal(match(pattern).pattern, pattern)
  }
})

test('each live-region text step matches exactly one registry entry', () => {
  const says = match('the "Updates" live region says "Saved"')
  assert.equal(says.pattern, 'the {string} live region says {string}')
  assert.deepEqual(valuesOf(says), ['Updates', 'Saved'])
  const empty = match('the "Updates" live region is empty')
  assert.equal(empty.pattern, 'the {string} live region is empty')
  assert.deepEqual(valuesOf(empty), ['Updates'])
})

test('the politeness step matches exactly one entry for each politeness', () => {
  for (const politeness of ['polite', 'assertive', 'off']) {
    const found = match(`the "Updates" live region is ${politeness}`)
    assert.equal(found.pattern, 'the {string} live region is {politeness}')
    assert.deepEqual(valuesOf(found), ['Updates', politeness])
  }
})

test('the politeness step matches no entry for another value', () => {
  assert.throws(
    () => match('the "Updates" live region is loud'),
    /matches 0 registry entries/u,
  )
})

test('the controls step matches exactly one entry for each owner and popup', () => {
  for (const owner of ['button', 'combobox']) {
    for (const popup of ['dialog', 'listbox', 'menu', 'tooltip']) {
      const found = match(`the "Country" ${owner} controls the "List" ${popup}`)
      assert.equal(
        found.pattern,
        'the {string} {owner} controls the {string} {popup}',
      )
      assert.deepEqual(valuesOf(found), ['Country', owner, 'List', popup])
    }
  }
})

test('the description step matches exactly one entry for each owner', () => {
  for (const owner of ['button', 'combobox']) {
    const found = match(
      `the "Help" ${owner} is described by the "More" tooltip`,
    )
    assert.equal(
      found.pattern,
      'the {string} {owner} is described by the {string} tooltip',
    )
    assert.deepEqual(valuesOf(found), ['Help', owner, 'More'])
  }
})

test('each popup state step matches exactly one entry for each popup', () => {
  for (const state of ['is open', 'is closed', 'is in the top layer']) {
    for (const popup of ['dialog', 'listbox', 'menu', 'tooltip']) {
      const found = match(`the "Actions" ${popup} ${state}`)
      assert.equal(found.pattern, `the {string} {popup} ${state}`)
      assert.deepEqual(valuesOf(found), ['Actions', popup])
    }
  }
})

test('the popup steps match no entry for another owner or popup', () => {
  for (const text of [
    'the "Country" textbox controls the "List" listbox',
    'the "Country" combobox controls the "List" grid',
    'the "Help" link is described by the "More" tooltip',
    'the "Help" button is described by the "More" dialog',
    'the "Actions" grid is open',
    'the "Actions" navigation is closed',
    'the "Actions" group is in the top layer',
  ]) {
    assert.throws(() => match(text), /matches 0 registry entries/u)
  }
})

test('each example Given matches exactly one registry entry', () => {
  for (const pattern of [
    'the {example} example',
    'the {example} example at a narrow viewport',
  ]) {
    const found = match(pattern.replace('{example}', '"Footer"'))
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), ['Footer'])
  }
})

test('each field, file, text and list step matches exactly one entry', () => {
  for (const [pattern, args] of [
    ['I type {string} into the {string} field', ['abc', 'Name']],
    ['I clear the {string} field', ['Name']],
    ['the {string} field has the value {string}', ['Name', 'abc']],
    ['the {string} field is masked', ['Password']],
    ['the {string} field is not masked', ['Password']],
    ['the {string} button controls the {string} field', ['Show', 'Password']],
    [
      'the {string} field is masked exactly when the {string} button is not pressed',
      ['Password', 'Show'],
    ],
    ['the {string} field is invalid', ['Name']],
    ['the {string} field is not invalid', ['Name']],
    ['the {string} field holds no files', ['Proof']],
    ['the text {string} is visible', ['2 left']],
    ['the {string} live region comes to say {string}', ['Updates', 'Saved']],
    ['the items of the {string} list read {string}', ['Rules', 'a, b']],
  ]) {
    let index = 0
    const found = match(
      pattern.replace(/\{string\}/g, () => `"${args[index++]}"`),
    )
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), args)
  }
})

test('the file steps match exactly one entry for one file and for several', () => {
  for (const [word, files] of [
    ['file', 'a.pdf'],
    ['files', 'a.pdf, b.txt'],
  ]) {
    const chosen = match(`I choose the ${word} "${files}" in the "Proof" field`)
    assert.equal(
      chosen.pattern,
      'I choose the file(s) {string} in the {string} field',
    )
    assert.deepEqual(valuesOf(chosen), [files, 'Proof'])
    const held = match(`the "Proof" field holds the ${word} "${files}"`)
    assert.equal(held.pattern, 'the {string} field holds the file(s) {string}')
    assert.deepEqual(valuesOf(held), ['Proof', files])
  }
})

test('focus on a link, field or heading matches exactly one entry', () => {
  for (const element of ['link', 'field', 'heading']) {
    const found = match(`focus is on the "Name" ${element}`)
    assert.equal(found.pattern, 'focus is on the {string} {element}')
    assert.deepEqual(valuesOf(found), ['Name', element])
  }
})

test('a button is not an element, so its focus step stays unambiguous', () => {
  assert.equal(
    match('focus is on the "X" button').pattern,
    'focus is on the {string} button',
  )
  assert.throws(
    () => match('focus is on the "X" region'),
    /matches 0 registry entries/u,
  )
})

test('a key on a link, field or heading matches exactly one entry', () => {
  for (const element of ['link', 'field', 'heading']) {
    const found = match(`I press Enter on the "Name" ${element}`)
    assert.equal(found.pattern, 'I press {key} on the {string} {element}')
    assert.deepEqual(valuesOf(found), ['Enter', 'Name', element])
  }
})

test('a press outside matches one entry for a panel and for a dialog', () => {
  for (const outside of ['panel', 'dialog']) {
    const found = match(`I press outside the "Menu" ${outside}`)
    assert.equal(found.pattern, 'I press outside the {string} {outside}')
    assert.deepEqual(valuesOf(found), ['Menu', outside])
  }
  assert.throws(
    () => match('I press outside the "Menu" button'),
    /matches 0 registry entries/u,
  )
})

test('each navigation, pointer and dialog step matches exactly one entry', () => {
  for (const [pattern, args] of [
    ['I hover over the {string} button', ['Save']],
    ['I hover over the {string} link', ['Help']],
    ['I hover over the {string} tooltip', ['Saves']],
    ['I move the pointer away', []],
    ['I follow the {string} link', ['Apply']],
    ['the {string} link is current', ['Apply']],
    ['the {string} link is not current', ['Apply']],
    ["the page's fragment is {string}", ['#apply']],
    ['I scroll to the {string} heading', ['Apply']],
    ['at most one link in the {string} navigation is current', ['On']],
    [
      'every link in the {string} navigation points to an element on the page',
      ['On'],
    ],
    ['the page outside the {string} dialog is inert', ['Submit?']],
    ['while the {string} dialog is open, focus is inside it', ['Submit?']],
    [
      'the {string} panel is visible exactly when its button is expanded',
      ['Menu'],
    ],
    [
      'the {string} panel has hidden exactly when its button is collapsed',
      ['Menu'],
    ],
  ]) {
    let index = 0
    const found = match(
      pattern.replace(/\{string\}/g, () => `"${args[index++]}"`),
    )
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), args)
  }
})

test('each combobox, option and grid step matches exactly one entry', () => {
  for (const [pattern, args] of [
    ['the {string} combobox is expanded', ['Pathway']],
    ['the {string} combobox is collapsed', ['Pathway']],
    ['the active option of the {string} combobox is {string}', ['P', 'IT']],
    ['the {string} combobox has no active option', ['Pathway']],
    ['the options of the {string} listbox read {string}', ['P', 'IT, Care']],
    ['I press the {string} option', ['IT']],
    [
      'the {string} combobox is expanded exactly when the {string} listbox is open',
      ['Pathway', 'Pathway'],
    ],
    ['only the active option of the {string} combobox is selected', ['P']],
    ['the cell of the {string} button is selected', ['15']],
    ['the cell of the {string} button is not selected', ['15']],
    ['every grid has at most one selected cell', []],
    ['the {string} button is current', ['22']],
    ['the {string} button is not current', ['22']],
    ['the {string} button is disabled', ['7']],
    ['the {string} button is not disabled', ['7']],
    ['every grid has one tab stop', []],
  ]) {
    let index = 0
    const found = match(
      pattern.replace(/\{string\}/g, () => `"${args[index++]}"`),
    )
    assert.equal(found.pattern, pattern)
    assert.deepEqual(valuesOf(found), args)
  }
})

test('each Page key, alone or with Shift, matches exactly one entry for each key step', () => {
  for (const key of ['PageUp', 'PageDown', 'Shift+PageUp', 'Shift+PageDown']) {
    const bare = match(`I press ${key}`)
    assert.equal(bare.pattern, 'I press {key}')
    assert.deepEqual(valuesOf(bare), [key])
    const named = match(`I press ${key} on the "1" button`)
    assert.equal(named.pattern, 'I press {key} on the {string} button')
    assert.deepEqual(valuesOf(named), [key, '1'])
    const link = match(`I press ${key} on the "1" link`)
    assert.equal(link.pattern, 'I press {key} on the {string} {element}')
    assert.deepEqual(valuesOf(link), [key, '1', 'link'])
  }
})
