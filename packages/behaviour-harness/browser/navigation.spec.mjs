import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target for the link, fragment and scrolling steps: an in-page
// navigation whose current link follows a press and scrolling.

function navigationPage() {
  document.body.innerHTML = `<nav aria-label="On this page" style="position: fixed; top: 0; right: 0">
    <a href="#first" aria-current="location">First</a>
    <a href="#second">Second</a>
  </nav>
  <main style="padding-top: 80px">
    <h2 id="first" tabindex="-1">First part</h2>
    <div style="height: 900px"></div>
    <h2 id="second" tabindex="-1">Second part</h2>
    <div style="height: 900px"></div>
  </main>`
  const links = [...document.querySelectorAll('nav a')]
  const mark = (current) => {
    for (const link of links) {
      if (link === current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    }
  }
  for (const link of links) {
    link.addEventListener('click', (event) => {
      event.preventDefault()
      const id = link.getAttribute('href')
      history.replaceState(null, '', id)
      const heading = document.querySelector(id)
      heading.scrollIntoView()
      heading.focus({ preventScroll: true })
      mark(link)
    })
  }
  window.addEventListener('scroll', () => {
    const passed = links.filter(
      (link) =>
        document
          .querySelector(link.getAttribute('href'))
          .getBoundingClientRect().top <= 1,
    )
    mark(passed.at(-1) ?? links[0])
  })
}

const navigation = defineTarget({
  name: 'reference',
  examples: {
    Navigation: async (page) => {
      // A served page: `about:blank` cannot take a fragment from a script.
      const url = 'http://navigation.test/'
      await page.route(url, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><html lang="en"><title>Navigation</title></html>',
        }),
      )
      await page.goto(url)
      await page.evaluate(navigationPage)
    },
  },
})

const run = (page, steps, target = navigation) =>
  runScenarios(
    page,
    loadFeature(
      `@target:reference
Feature: Navigation

  Scenario: Navigation
    Given the "Navigation" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
      'navigation.feature',
      [target],
    ),
    createRunner(),
    { check: async () => {} },
  )

const ONE = 'at most one link in the "On this page" navigation is current'
const EVERY =
  'every link in the "On this page" navigation points to an element on the page'

test('the working navigation passes every link, fragment and scroll step', async ({
  page,
}) => {
  expect(
    await run(page, [
      'the "First" link is current',
      'the "Second" link is not current',
      'the page\'s fragment is ""',
      ONE,
      EVERY,
      'I follow the "Second" link',
      'the "Second" link is current',
      'the "First" link is not current',
      'focus is on the "Second part" heading',
      'the page\'s fragment is "#second"',
      'I press Enter on the "First" link',
      'the "First" link is current',
      'focus is on the "First part" heading',
      'focus is not lost',
      'I scroll to the "Second part" heading',
      'the "Second" link is current',
      'I scroll to the "First part" heading',
      'the "First" link is current',
      'I press Tab on the "Second" link',
      'focus is not lost',
    ]),
  ).toEqual([])
})

// Each planted fault, the steps it breaks and what the failure says.

function followsNothing() {
  for (const link of document.querySelectorAll('nav a')) {
    link.addEventListener(
      'click',
      (event) => {
        event.preventDefault()
        event.stopImmediatePropagation()
      },
      true,
    )
  }
  const clone = document.querySelector('nav').cloneNode(true)
  document.querySelector('nav').replaceWith(clone)
  clone.addEventListener('click', (event) => event.preventDefault())
}

function twoCurrent() {
  document.querySelectorAll('nav a')[1].setAttribute('aria-current', 'location')
}

function neverCurrent() {
  document.querySelector('nav a').setAttribute('aria-current', 'false')
}

function linkAstray() {
  document.querySelectorAll('nav a')[1].setAttribute('href', '#missing')
}

function cannotScroll() {
  document.querySelector('main').style.cssText =
    'height: 200px; overflow: hidden'
}

function blursOnKeydown() {
  document
    .querySelector('nav a')
    .addEventListener('keydown', () => document.activeElement.blur())
}

function refusesFocus() {
  document.querySelector('h2').removeAttribute('tabindex')
}

for (const [how, fault, steps, message] of [
  [
    'a link that does nothing',
    followsNothing,
    ['I follow the "Second" link', 'the "Second" link is current'],
    'has no aria-current',
  ],
  [
    'a fragment never set',
    followsNothing,
    ['I follow the "Second" link', 'the page\'s fragment is "#second"'],
    'but it is ""',
  ],
  [
    'two current links',
    twoCurrent,
    ['the "Second" link is not current'],
    'has aria-current="location"',
  ],
  ['two current links', twoCurrent, [ONE], '"First", "Second" are current'],
  [
    'a link that is not current',
    neverCurrent,
    ['the "First" link is current'],
    'has aria-current="false"',
  ],
  ['a link with no section', linkAstray, [EVERY], 'href="#missing"'],
  [
    'a current link that does not follow scrolling',
    cannotScroll,
    ['I scroll to the "Second part" heading', 'the "Second" link is current'],
    'has no aria-current',
  ],
  [
    'a link that drops focus on a key',
    blursOnKeydown,
    ['I press End on the "First" link', 'focus is not lost'],
    'and is on none now',
  ],
  [
    'a heading that cannot take focus',
    refusesFocus,
    ['I press Enter on the "First part" heading'],
    'cannot move focus to the heading named "First part"',
  ],
]) {
  test(`${how} fails the step "${steps.at(-1)}"`, async ({ page }) => {
    const failures = await run(page, steps, withFault(navigation, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${steps.at(-1)}"`)
    expect(failures[0]).toContain(message)
  })
}
