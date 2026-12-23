import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target for the hover, press-outside, dialog and single-panel
// steps: a button with a tooltip, a disclosure and a modal dialog.

function pointerPage() {
  document.body.innerHTML = `<main style="padding: 40px">
    <span id="tip-owner">
      <button type="button" aria-describedby="tip">Save</button>
      <span role="tooltip" id="tip" hidden style="display: block; width: 200px">Saves it</span>
    </span>
    <p><a href="#none" aria-describedby="about">Help</a>
      <span role="tooltip" id="about" hidden>About help</span></p>
    <button type="button" aria-expanded="false" aria-controls="list">Languages</button>
    <ul id="list" hidden><li>Deutsch</li></ul>
    <button type="button" aria-controls="ask">Finish</button>
    <dialog id="ask" aria-label="Submit?"><button type="button">Keep editing</button></dialog>
  </main>`
  // An author display rule would show a hidden element.
  const style = document.createElement('style')
  style.textContent = '[hidden] { display: none !important }'
  document.head.append(style)
  const tip = document.querySelector('#tip')
  const owner = document.querySelector('#tip-owner')
  owner.addEventListener('mouseenter', () => (tip.hidden = false))
  owner.addEventListener('mouseleave', () => (tip.hidden = true))
  const about = document.querySelector('#about')
  const link = document.querySelector('a')
  link.addEventListener('mouseenter', () => (about.hidden = false))
  link.addEventListener('mouseleave', () => (about.hidden = true))
  const toggle = document.querySelector('[aria-expanded]')
  const list = document.querySelector('#list')
  const expand = (open) => {
    toggle.setAttribute('aria-expanded', String(open))
    list.hidden = !open
  }
  toggle.addEventListener('click', () =>
    expand(toggle.getAttribute('aria-expanded') !== 'true'),
  )
  document.addEventListener('click', (event) => {
    if (!toggle.contains(event.target) && !list.contains(event.target)) {
      expand(false)
    }
  })
  const dialog = document.querySelector('dialog')
  document
    .querySelector('[aria-controls="ask"]')
    .addEventListener('click', () => dialog.showModal())
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect()
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    if (event.detail > 0 && outside) dialog.close()
  })
}

const pointer = defineTarget({
  name: 'reference',
  examples: {
    Pointer: async (page) => {
      await page.setContent(
        '<!doctype html><html lang="en"><title>Pointer</title></html>',
      )
      await page.evaluate(pointerPage)
    },
  },
})

const run = (page, scenarios, target = pointer) =>
  runScenarios(
    page,
    loadFeature(
      `@target:reference
Feature: Pointer
${scenarios
  .map(
    (steps, index) => `
  Scenario: ${index}
    Given the "Pointer" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
  )
  .join('')}`,
      'pointer.feature',
      [target],
    ),
    createRunner(),
    { check: async () => {} },
  )

const OPEN = 'the "Saves it" tooltip is open'
const CLOSED = 'the "Saves it" tooltip is closed'
const VISIBLE =
  'the "Languages" panel is visible exactly when its button is expanded'
const HIDDEN =
  'the "Languages" panel has hidden exactly when its button is collapsed'
const INERT = 'the page outside the "Submit?" dialog is inert'
const HELD = 'while the "Submit?" dialog is open, focus is inside it'

test('the working target passes every pointer, dialog and panel step', async ({
  page,
}) => {
  expect(
    await run(page, [
      [
        CLOSED,
        'I hover over the "Save" button',
        OPEN,
        'I hover over the "Saves it" tooltip',
        OPEN,
        'I move the pointer away',
        CLOSED,
        'I hover over the "Help" link',
        'the "About help" tooltip is open',
        'focus is not lost',
        'I hover over the "Save" button',
      ],
      // A new render is not hovered by the pointer of the scenario before.
      [CLOSED],
      [
        VISIBLE,
        HIDDEN,
        'I press the "Languages" button',
        VISIBLE,
        HIDDEN,
        'I press outside the "Languages" panel',
        'the "Languages" panel is collapsed',
      ],
      [
        HELD,
        'I press the "Finish" button',
        HELD,
        INERT,
        'I press outside the "Submit?" dialog',
        'the "Submit?" dialog is closed',
      ],
    ]),
  ).toEqual([])
})

// Each planted fault, the steps it breaks and what the failure says.

function tooltipNeverOpens() {
  const owner = document.querySelector('#tip-owner')
  owner.addEventListener(
    'mouseenter',
    () => (document.querySelector('#tip').hidden = true),
  )
}

function tooltipStaysOpen() {
  document
    .querySelector('#tip-owner')
    .addEventListener(
      'mouseleave',
      () => (document.querySelector('#tip').hidden = false),
    )
}

function cornerButton() {
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<button type="button" style="position: fixed; top: 0; left: 0">Corner</button>',
    )
}

function ignoresOutside() {
  document
    .querySelector('main')
    .addEventListener('click', (event) => event.stopPropagation())
  document.addEventListener(
    'click',
    (event) => {
      if (event.target === document.documentElement) {
        event.stopImmediatePropagation()
      }
    },
    true,
  )
}

function dialogIgnoresOutside() {
  document
    .querySelector('dialog')
    .addEventListener(
      'click',
      (event) => event.stopImmediatePropagation(),
      true,
    )
  document.addEventListener(
    'click',
    (event) => {
      if (event.target.localName === 'dialog') event.stopImmediatePropagation()
    },
    true,
  )
}

function notModal() {
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => dialog.show()
}

function focusLeaves() {
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => {
    dialog.show()
    document.querySelector('button').focus()
  }
}

function shownWhileCollapsed() {
  document.querySelector('#list').hidden = false
}

function keptInLayout() {
  const list = document.querySelector('#list')
  list.hidden = false
  list.style.display = 'none'
}

function linkTooltipNeverOpens() {
  const link = document.querySelector('a')
  link.addEventListener(
    'mouseenter',
    () => (document.querySelector('#about').hidden = true),
  )
}

function tooltipClosesUnderPointer() {
  const tip = document.querySelector('#tip')
  tip.addEventListener('mouseenter', () => (tip.hidden = true))
}

// The button covers the viewport's top-left corner, with its panel below it.
// Each press records where it landed and the two boxes as they were then.
function cornerToggle() {
  const toggle = document.querySelector('[aria-expanded]')
  const list = document.querySelector('#list')
  toggle.style.cssText =
    'position: fixed; top: 0; left: 0; width: 100px; height: 40px'
  list.style.cssText =
    'position: fixed; top: 40px; left: 0; margin: 0; width: 200px; height: 100px'
  window.presses = []
  document.addEventListener(
    'click',
    (event) => {
      const { clientX: x, clientY: y, target } = event
      const inBox = (element) => {
        const box = element.getBoundingClientRect()
        return x >= box.left && x < box.right && y >= box.top && y < box.bottom
      }
      window.presses.push({
        onPair: toggle.contains(target) || list.contains(target),
        inButton: inBox(toggle),
        inPanel: inBox(list),
      })
    },
    true,
  )
}

test('a press outside a panel misses a button that covers the corner', async ({
  page,
}) => {
  const steps = [
    'I press the "Languages" button',
    'I press outside the "Languages" panel',
    'the "Languages" panel is collapsed',
  ]
  expect(await run(page, [steps], withFault(pointer, cornerToggle))).toEqual([])
  const presses = await page.evaluate(() => window.presses)
  expect(presses).toHaveLength(2)
  expect(presses[1]).toEqual({
    onPair: false,
    inButton: false,
    inPanel: false,
  })
})

// The dialog is not modal, and the rest of the page is made inert.
function inertByHand() {
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => {
    for (const element of document.querySelectorAll('main > :not(dialog)')) {
      element.inert = true
    }
    dialog.show()
  }
}

test('a dialog that is not modal passes when the rest is inert', async ({
  page,
}) => {
  const steps = ['I press the "Finish" button', INERT]
  expect(await run(page, [steps], withFault(pointer, inertByHand))).toEqual([])
})

for (const [how, fault, steps, message] of [
  [
    'a link whose tooltip never opens',
    linkTooltipNeverOpens,
    ['I hover over the "Help" link', 'the "About help" tooltip is open'],
    'is closed',
  ],
  [
    'a tooltip that closes under the pointer',
    tooltipClosesUnderPointer,
    [
      'I hover over the "Save" button',
      'I hover over the "Saves it" tooltip',
      OPEN,
    ],
    'is closed',
  ],
  [
    'a tooltip that never opens',
    tooltipNeverOpens,
    ['I hover over the "Save" button', OPEN],
    'is closed',
  ],
  [
    'a tooltip that never closes',
    tooltipStaysOpen,
    ['I hover over the "Save" button', 'I move the pointer away', CLOSED],
    'to be closed, but it is visible',
  ],
  [
    'a button in the corner',
    cornerButton,
    ['I move the pointer away'],
    'is at the top-left corner',
  ],
  [
    'a panel that ignores a press outside',
    ignoresOutside,
    [
      'I press the "Languages" button',
      'I press outside the "Languages" panel',
      'the "Languages" panel is collapsed',
    ],
    'aria-expanded="false"',
  ],
  [
    'a dialog that ignores a press outside',
    dialogIgnoresOutside,
    [
      'I press the "Finish" button',
      'I press outside the "Submit?" dialog',
      'the "Submit?" dialog is closed',
    ],
    'to be closed, but it is visible',
  ],
  [
    'a dialog that is not modal',
    notModal,
    ['I press the "Finish" button', INERT],
    'these are not inert',
  ],
  [
    'a dialog that lets focus leave',
    focusLeaves,
    ['I press the "Finish" button', HELD],
    'expected focus inside the open dialog',
  ],
  [
    'a panel shown while collapsed',
    shownWhileCollapsed,
    [VISIBLE],
    'is visible while aria-expanded is "false"',
  ],
  [
    'a collapsed panel without hidden',
    keptInLayout,
    [HIDDEN],
    'does not have the hidden attribute',
  ],
]) {
  test(`${how} fails its step`, async ({ page }) => {
    const failures = await run(page, [steps], withFault(pointer, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${steps.at(-1)}"`)
    expect(failures[0]).toContain(message)
  })
}
