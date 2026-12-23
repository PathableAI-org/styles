import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFixtures } from '@pathableai/fixtures'
import { accordionMarkup } from './reference/accordion.mjs'
import { accordionFixtureConfigurations } from './targets/accordion.mjs'
import { reference } from './targets/reference.mjs'

/**
 * The structure of a piece of accordion markup: its tags in order, each open
 * tag with its attributes sorted by name and its classes sorted. Text is left
 * out. Each id is replaced by its place among the ids, and each aria-controls
 * value by the place of the id it names, so the comparison keeps which
 * button controls which panel but not the id's spelling.
 *
 * The markup is the simple, well-formed HTML of the accordion fixtures and the
 * generated reference markup; this is not a general HTML parser.
 */
function structure(html) {
  const tags = [
    ...html
      .replace(/<!--[\s\S]*?-->/gu, '')
      .matchAll(/<(\/?)([a-z0-9]+)([^>]*)>/gu),
  ].map(([, closing, name, rest]) => ({
    closing: closing === '/',
    name,
    attributes: [...rest.matchAll(/([a-z-]+)(?:="([^"]*)")?/gu)].map(
      ([, attribute, value]) => [attribute, value ?? ''],
    ),
  }))
  const places = new Map()
  for (const tag of tags) {
    for (const [attribute, value] of tag.attributes) {
      if (attribute === 'id') places.set(value, `#${places.size + 1}`)
    }
  }
  return tags.map(({ closing, name, attributes }) => {
    if (closing) return `</${name}>`
    const normal = attributes
      .map(([attribute, value]) => {
        if (attribute === 'id' || attribute === 'aria-controls') {
          return [attribute, places.get(value) ?? `unknown id "${value}"`]
        }
        if (attribute === 'class') {
          return [
            attribute,
            value.split(/\s+/u).filter(Boolean).sort().join(' '),
          ]
        }
        return [attribute, value]
      })
      .sort(([a], [b]) => a.localeCompare(b))
    return `<${name}${normal.map(([attribute, value]) => ` ${attribute}="${value}"`).join('')}>`
  })
}

const [record] = readFixtures(undefined, { folders: ['accordion'] })

test('the reference target names exactly the canonical accordion fixtures as its examples', () => {
  const fixtureNames = [...record.fixtures.keys()].sort()
  assert.deepEqual(Object.keys(reference.examples).sort(), fixtureNames)
  assert.deepEqual(
    Object.keys(accordionFixtureConfigurations).sort(),
    fixtureNames,
  )
})

for (const [state, configuration] of Object.entries(
  accordionFixtureConfigurations,
)) {
  test(`the generated markup matches the "${state}" fixture for its configuration`, () => {
    const fixture = record.fixtures.get(state)
    assert.ok(fixture, `no canonical accordion fixture is named "${state}"`)
    assert.deepEqual(
      structure(accordionMarkup(configuration)),
      structure(fixture.html),
    )
  })
}

test('the comparison sees a difference in classes, attributes or structure', () => {
  const generated = accordionMarkup(accordionFixtureConfigurations.default)
  const changes = [
    generated.replaceAll(
      'pathable-accordion__content',
      'pathable-accordion__panel',
    ),
    generated
      .replace(' data-allow-multiple', '')
      .replace(
        'class="pathable-accordion"',
        'class="pathable-accordion" data-allow-multiple',
      ),
    generated.replace('aria-expanded="true"', 'aria-expanded="false"'),
    generated.replaceAll('<h3 ', '<h2 ').replaceAll('</h3>', '</h2>'),
    generated.replace(
      'aria-controls="reference-accordion-panel-1"',
      'aria-controls="reference-accordion-panel-2"',
    ),
  ]
  for (const changed of changes) {
    assert.notDeepEqual(structure(changed), structure(generated))
  }
  assert.deepEqual(
    structure(generated.replaceAll('Section', 'Part')),
    structure(generated),
  )
})
