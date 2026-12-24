import { expect, test } from '@playwright/test'
import { createAxeChecker } from '../a11y.mjs'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { walkFeature } from '../walk.mjs'
import { walkBounds } from '../walk-config.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: a file input that takes several files and says in its
// status what input and change events it got.

function filesPage() {
  document.body.innerHTML = `<main>
    <h1>Upload</h1>
    <label for="proof">Proof</label>
    <input id="proof" type="file" multiple accept=".pdf">
    <label for="name">Name</label>
    <input id="name">
    <div role="status" aria-label="Events"></div>
  </main>`
  const input = document.querySelector('#proof')
  const status = document.querySelector('[role="status"]')
  for (const type of ['input', 'change']) {
    input.addEventListener(type, () => {
      const types = [...input.files].map((file) => file.type).join(' ')
      status.textContent += `${type}:${types};`
    })
  }
}

const files = defineTarget({
  name: 'reference',
  examples: {
    Files: async (page) => {
      await page.setContent(
        '<!doctype html><html lang="en"><title>Files</title></html>',
      )
      await page.evaluate(filesPage)
    },
  },
})

const contract = { check: async () => {} }

const load = (body, target) =>
  loadFeature(`@target:reference\nFeature: Files\n${body}`, 'files.feature', [
    target,
  ])

const run = (page, steps, target = files) =>
  runScenarios(
    page,
    load(
      `
  Scenario: Files
    Given the "Files" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
      target,
    ),
    createRunner(),
    contract,
  )

const CHOOSE = 'I choose the file "a.pdf" in the "Proof" field'
const HOLDS = 'the "Proof" field holds the file "a.pdf"'
const NONE = 'the "Proof" field holds no files'

test('choosing files replaces them and fires input and change', async ({
  page,
}) => {
  const word =
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  expect(
    await run(page, [
      NONE,
      CHOOSE,
      HOLDS,
      'the "Events" live region says "input:application/pdf;change:application/pdf;"',
      'I choose the files "b.docx, c.jpg, d.png, e.txt" in the "Proof" field',
      'the "Proof" field holds the files "b.docx, c.jpg, d.png, e.txt"',
      `the "Events" live region says "input:application/pdf;change:application/pdf;input:${word} image/jpeg image/png text/plain;change:${word} image/jpeg image/png text/plain;"`,
    ]),
  ).toEqual([])
})

// Planted: the field drops what was chosen.
function dropsFiles() {
  const input = document.querySelector('#proof')
  input.addEventListener('change', () => (input.value = ''))
}

// Planted: the field holds a file nobody chose.
function holdsAFile() {
  const transfer = new DataTransfer()
  transfer.items.add(new File(['x'], 'z.pdf'))
  document.querySelector('#proof').files = transfer.files
}

function disabledInput() {
  document.querySelector('#proof').disabled = true
}

function textInput() {
  document.querySelector('#proof').type = 'text'
}

for (const [how, fault, steps, message] of [
  ['a field that drops the files', dropsFiles, [CHOOSE, HOLDS], 'it holds ""'],
  ['a field that holds a file', holdsAFile, [NONE], 'it holds "z.pdf"'],
  ['a disabled field', disabledInput, [CHOOSE], 'it is disabled'],
  ['a field of another type', textInput, [CHOOSE], 'it is not a file input'],
  ['another type holding none', textInput, [NONE], 'is not a file input'],
]) {
  test(`${how} fails its step`, async ({ page }) => {
    const failures = await run(page, steps, withFault(files, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${steps.at(-1)}"`)
    expect(failures[0]).toContain(message)
  })
}

// W5: Enter and Space on a focused file input open a file chooser.

const KEYS = ['I press Tab', 'I press Enter', 'I press Space', NONE]

const WALK = `
  @invariant
  Scenario: No file is chosen
    Then the "Proof" field holds no files
`

const walk = (page, target) =>
  walkFeature(
    page,
    load(WALK, target),
    walkBounds({ BEHAVIOUR_WALK_LENGTH: '2' }),
    {
      runner: createRunner(),
      axe: createAxeChecker(),
      contract,
    },
  )

// Planted: Enter on the field takes a file, as a chooser left to pick would.
function enterTakesAFile() {
  const input = document.querySelector('#proof')
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    const transfer = new DataTransfer()
    transfer.items.add(new File(['x'], 'z.pdf'))
    input.files = transfer.files
  })
}

test('W5: a scenario and a walk that open a file chooser finish', async ({
  page,
}) => {
  expect(await run(page, KEYS)).toEqual([])
  // The harness handles the chooser, so none is shown or left pending.
  expect(page.listenerCount('filechooser')).toBe(1)
  expect(await walk(page, files)).toEqual([])
})

test('W5: a walk handles the choosers of a page no scenario ran on', async ({
  page,
}) => {
  expect(await walk(page, files)).toEqual([])
  expect(page.listenerCount('filechooser')).toBe(1)
})

test('W5: a field that takes a file on Enter fails both', async ({ page }) => {
  const target = withFault(files, enterTakesAFile)
  const failures = await run(page, KEYS, target)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('it holds "z.pdf"')
  const walked = await walk(page, target)
  expect(walked).toHaveLength(1)
  expect(walked[0]).toContain('I press Enter')
  expect(walked[0]).toContain('it holds "z.pdf"')
})
