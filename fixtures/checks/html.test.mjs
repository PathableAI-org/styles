/**
 * Integration tests: run the real HTML check on markup that must fail, so a
 * check that silently stops enforcing (a lost configuration) fails here.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { validateHtml } from './html.mjs'

const ruleIds = (results) =>
  new Set(results.flatMap((result) => result.messages.map((m) => m.ruleId)))

const file = (source) => [{ filePath: 'scratch/file.html', source }]

test('html-validate applies the fixtures configuration outside fixtures/', async () => {
  const { results } = await validateHtml(
    file(
      [
        '<ul class="pathable-activity-list" role="list" aria-labelledby="nowhere">',
        '  <li class="pathable-activity-row" role="listitem" style="color: #ccc">Row</li>',
        '</ul>',
        '',
      ].join('\n'),
    ),
  )
  const ids = ruleIds(results)
  for (const id of [
    'no-redundant-role',
    'no-missing-references',
    'no-inline-style',
  ])
    assert.ok(ids.has(id), `expected ${id}, got ${[...ids].join(', ')}`)
})

test('html-validate rejects inline directive comments', async () => {
  const { results } = await validateHtml(
    file(
      '<!-- [html-validate-disable no-inline-style] -->\n<p style="color: #ccc">Text</p>\n',
    ),
  )
  assert.ok(ruleIds(results).has('fixtures-no-directives'))
})

test('html-validate rejects directive comments without brackets', async () => {
  const { results } = await validateHtml(
    file(
      '<!-- html-validate-disable no-inline-style -->\n<p style="color: #ccc">Text</p>\n',
    ),
  )
  assert.ok(ruleIds(results).has('fixtures-no-directives'))
})

test('the HTML check ignores nothing it is given: it counts every file', async () => {
  const { files } = await validateHtml([
    ...file('<p>Text</p>\n'),
    ...file('<p>More</p>\n'),
  ])
  assert.equal(files, 2)
})
