import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: a password field with its toggle, a field that reports
// its keys, a text area, a number field, a link, a heading, visible and hidden
// texts and a named list.

function fieldsPage() {
  document.body.innerHTML = `<main>
    <h1 tabindex="0">Account</h1>
    <label for="name">Name</label>
    <input id="name" value="Ada">
    <label for="password">Password</label>
    <input id="password" type="password">
    <button type="button" aria-pressed="false" aria-controls="password">Show password</button>
    <label for="notes">Notes</label>
    <textarea id="notes"></textarea>
    <label for="count">Count</label>
    <input id="count" type="number" value="4">
    <input aria-label="Hidden twin" hidden>
    <input aria-label="Hidden twin">
    <a href="#help">Help</a>
    <output id="keys"></output>
    <p><span aria-hidden="true">2 characters   left</span></p>
    <p style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)"><span>2 characters left</span></p>
    <p style="visibility: hidden">2 characters left</p>
    <h2 id="rules">Rules</h2>
    <ul aria-labelledby="rules">
      <li>One letter <span style="position: absolute; width: 1px; height: 1px; overflow: hidden">done</span></li>
      <li>One
        number</li>
    </ul>
    <div style="visibility: collapse"><input aria-label="Hidden twin"></div>
  </main>`
  const name = document.querySelector('#name')
  const log = []
  for (const type of ['keydown', 'input', 'keyup']) {
    name.addEventListener(type, () => {
      log.push(type)
      document.querySelector('#keys').textContent = log.join(' ')
    })
  }
  const toggle = document.querySelector('button')
  toggle.addEventListener('click', () => {
    const shown = toggle.getAttribute('aria-pressed') !== 'true'
    toggle.setAttribute('aria-pressed', String(shown))
    document.querySelector('#password').type = shown ? 'text' : 'password'
  })
  name.addEventListener('input', () => {
    name.setAttribute('aria-invalid', String(name.value === ''))
  })
}

const fields = defineTarget({
  name: 'reference',
  examples: {
    Fields: async (page) => {
      await page.setContent(
        '<!doctype html><html lang="en"><title>Fields</title></html>',
      )
      await page.evaluate(fieldsPage)
    },
  },
})

const run = (page, steps, target = fields) =>
  runScenarios(
    page,
    loadFeature(
      `@target:reference
Feature: Fields

  Scenario: Fields
    Given the "Fields" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
      'fields.feature',
      [target],
    ),
    createRunner(),
    { check: async () => {} },
  )

const WORKING = [
  'the "Name" field has the value "Ada"',
  'I type "é!" into the "Name" field',
  'the "Name" field has the value "Adaé!"',
  'the text "keydown input keyup keydown input keyup" is visible',
  'focus is on the "Name" field',
  'focus is not lost',
  'I clear the "Name" field',
  'the "Name" field has the value ""',
  'the "Name" field is invalid',
  'I type "B" into the "Name" field',
  'the "Name" field is not invalid',
  'I type "a\\nb" into the "Notes" field',
  'I type "2" into the "Count" field',
  'the "Count" field has the value "42"',
  'the "Hidden twin" field is not masked',
  'the "Password" field is masked',
  'the "Name" field is not invalid',
  'the "Show password" button controls the "Password" field',
  'the "Password" field is masked exactly when the "Show password" button is not pressed',
  'I press the "Show password" button',
  'the "Password" field is not masked',
  'the "Password" field is masked exactly when the "Show password" button is not pressed',
  'the text "2 characters left" is visible',
  'the items of the "Rules" list read "One letter done, One number"',
  'I press Tab',
]

test('the working fields target passes every field step', async ({ page }) => {
  expect(await run(page, WORKING)).toEqual([])
})

// The field steps cannot use a role query, so definitions.mjs copies the rule
// Playwright's role queries use for hidden elements. This fails when the two
// disagree, such as after a Playwright upgrade.
test('a field is found exactly when a role query counts it', async ({
  page,
}) => {
  await page.setContent(`<!doctype html><html lang="en"><title>Hidden</title>
    <input aria-label="Shown">
    <input aria-label="Attribute" hidden>
    <input aria-label="Overridden" hidden style="display: block">
    <div style="display: none"><input aria-label="Undisplayed"></div>
    <div style="visibility: hidden"><input aria-label="Invisible"></div>
    <div style="visibility: collapse"><input aria-label="Collapsed"></div>
    <div aria-hidden="true"><input aria-label="Aria"></div>
    <details><summary>More</summary><label>Closed <input></label></details>`)
  const runner = createRunner()
  const counts = {}
  for (const name of [
    'Shown',
    'Attribute',
    'Overridden',
    'Undisplayed',
    'Invisible',
    'Collapsed',
    'Aria',
    'Closed',
  ]) {
    counts[name] = await page
      .getByRole('textbox', { name, exact: true })
      .count()
    const step = runner.run({ page }, `the "${name}" field has the value ""`)
    if (counts[name] === 1) await step
    else await expect(step, name).rejects.toThrow('found none')
  }
  // Both answers occur, so the comparison above is not one-sided.
  expect(counts).toMatchObject({ Shown: 1, Collapsed: 0 })
})

test('focus is on a link and on a heading', async ({ page }) => {
  expect(
    await run(page, ['I press Tab', 'focus is on the "Account" heading']),
  ).toEqual([])
  expect(
    await run(page, [
      'I type "1" into the "Count" field',
      'I press Tab',
      'I press Tab',
      'focus is on the "Help" link',
    ]),
  ).toEqual([])
})

// Each planted fault, the steps it breaks and what the failure says.

function refusesKeys() {
  document
    .querySelector('#name')
    .addEventListener('keydown', (event) => event.preventDefault())
}

function refusesDeletion() {
  document.querySelector('#name').addEventListener('keydown', (event) => {
    if (event.key === 'Delete') event.preventDefault()
  })
}

function disabledName() {
  document.querySelector('#name').disabled = true
}

function neverInvalid() {
  document.querySelector('#name').addEventListener('input', (event) => {
    event.target.setAttribute('aria-invalid', 'false')
  })
}

function alwaysInvalid() {
  document.querySelector('#name').addEventListener('input', (event) => {
    event.target.setAttribute('aria-invalid', 'true')
  })
}

function plainPassword() {
  document.querySelector('#password').type = 'text'
}

function toggleKeepsMask() {
  document.querySelector('button').addEventListener('click', () => {
    document.querySelector('#password').type = 'password'
  })
}

function mixedToggle() {
  document.querySelector('button').setAttribute('aria-pressed', 'mixed')
}

function controlsAnother() {
  document.querySelector('button').setAttribute('aria-controls', 'name')
}

function duplicateId() {
  document
    .querySelector('main')
    .insertAdjacentHTML('beforeend', '<p id="password"></p>')
}

function secondName() {
  document
    .querySelector('main')
    .insertAdjacentHTML('beforeend', '<input aria-label="Name">')
}

function hiddenName() {
  document.querySelector('#name').setAttribute('aria-hidden', 'true')
}

function focusStolen() {
  document.addEventListener('keyup', () => document.activeElement.blur())
}

function textClipped() {
  document.querySelector('p').style.cssText =
    'position: absolute; width: 1px; height: 1px; overflow: hidden'
}

function textTwice() {
  document
    .querySelector('main')
    .insertAdjacentHTML('beforeend', '<p>2 characters left</p>')
}

function itemMissing() {
  document.querySelector('li').remove()
}

function secondList() {
  document
    .querySelector('main')
    .insertAdjacentHTML('beforeend', '<ul aria-label="Rules"></ul>')
}

// Planted: the field gives up focus once a key has been typed into it.
function blursOnKeyup() {
  const name = document.querySelector('#name')
  name.addEventListener('keyup', () => name.blur())
}

const MASKED_WHEN =
  'the "Password" field is masked exactly when the "Show password" button is not pressed'
const CONTROLS = 'the "Show password" button controls the "Password" field'
const VISIBLE = 'the text "2 characters left" is visible'
const ITEMS = 'the items of the "Rules" list read "One letter done, One number"'

for (const [how, fault, steps, message] of [
  [
    'a field that refuses keys',
    refusesKeys,
    [
      'I type "x" into the "Name" field',
      'the "Name" field has the value "Adax"',
    ],
    'but it has "Ada"',
  ],
  [
    'a field that refuses deletion',
    refusesDeletion,
    ['I clear the "Name" field', 'the "Name" field has the value ""'],
    'but it has "Ada"',
  ],
  [
    'a disabled field',
    disabledName,
    ['I type "x" into the "Name" field'],
    'cannot move focus to the field named "Name"',
  ],
  [
    'a field never marked invalid',
    neverInvalid,
    ['I clear the "Name" field', 'the "Name" field is invalid'],
    'has aria-invalid="false"',
  ],
  [
    'a field always marked invalid',
    alwaysInvalid,
    ['I type "x" into the "Name" field', 'the "Name" field is not invalid'],
    'has aria-invalid="true"',
  ],
  [
    'an unmasked password',
    plainPassword,
    ['the "Password" field is masked'],
    'but it is "text"',
  ],
  [
    'a toggle that keeps the mask',
    toggleKeepsMask,
    [
      'I press the "Show password" button',
      'the "Password" field is not masked',
    ],
    'to be an input that is not masked',
  ],
  [
    'a mask out of step with its toggle',
    toggleKeepsMask,
    ['I press the "Show password" button', MASKED_WHEN],
    'has the type "password" while',
  ],
  [
    'a toggle in another state',
    mixedToggle,
    [MASKED_WHEN],
    'aria-pressed="mixed"',
  ],
  [
    'a toggle that controls another field',
    controlsAnother,
    [CONTROLS],
    'to be the field named "Password"',
  ],
  [
    'a duplicated id',
    duplicateId,
    [CONTROLS],
    'exactly one element with id "password"',
  ],
  [
    'two fields of one name',
    secondName,
    ['the "Name" field has the value "Ada"'],
    'found several (2)',
  ],
  [
    'a hidden field',
    hiddenName,
    ['the "Name" field has the value "Ada"'],
    'found none',
  ],
  [
    'focus on the body',
    focusStolen,
    ['I type "x" into the "Name" field', 'focus is on the "Name" field'],
    'focus is on nothing (the body)',
  ],
  [
    'a field that loses focus as it is typed into',
    blursOnKeyup,
    ['I type "x" into the "Name" field', 'focus is not lost'],
    'and is on none now',
  ],
  [
    'focus on another element',
    refusesKeys,
    ['I press Tab', 'focus is on the "Help" link'],
    'focus is on <h1>Account',
  ],
  ['a visually hidden text', textClipped, [VISIBLE], 'found 0'],
  ['a text shown twice', textTwice, [VISIBLE], 'found 2'],
  ['a list that lost an item', itemMissing, [ITEMS], 'read "One number"'],
  [
    'two lists of one name',
    secondList,
    [ITEMS],
    'expected exactly one list named "Rules", found 2',
  ],
]) {
  test(`${how} fails its step`, async ({ page }) => {
    const failures = await run(page, steps, withFault(fields, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${steps.at(-1)}"`)
    expect(failures[0]).toContain(message)
  })
}
