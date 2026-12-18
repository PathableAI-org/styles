import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  attributeNamesIn,
  classOwners,
  classesInCss,
  modulesFor,
  rootClassesIn,
} from './css-modules.mjs'

const manifest = {
  modules: [
    { name: 'base', file: 'base.css', classes: [], requires: [] },
    {
      name: 'icon',
      file: 'icon.css',
      classes: ['pathable-icon'],
      requires: ['base'],
    },
    {
      name: 'icon-list',
      file: 'icon-list.css',
      classes: ['pathable-icon-list'],
      requires: ['base', 'icon'],
    },
    {
      name: 'tag',
      file: 'tag.css',
      classes: ['pathable-tag'],
      requires: ['base'],
    },
    {
      name: 'utilities',
      file: 'utilities.css',
      classes: ['pathable-margin-2'],
      requires: ['base'],
    },
  ],
}

test('classOwners maps each class to its module', () => {
  assert.deepEqual(
    [...classOwners(manifest)],
    [
      ['pathable-icon', 'icon'],
      ['pathable-icon-list', 'icon-list'],
      ['pathable-tag', 'tag'],
      ['pathable-margin-2', 'utilities'],
    ],
  )
})

test('modulesFor closes over requires and keeps manifest order', () => {
  assert.deepEqual(
    modulesFor('<ul class="pathable-icon-list app-x"></ul>', manifest),
    ['base', 'icon', 'icon-list', 'utilities'],
  )
})

test('modulesFor always includes base and utilities and ignores unknown classes', () => {
  assert.deepEqual(modulesFor('<p class="pathable-unknown"></p>', manifest), [
    'base',
    'utilities',
  ])
})

test('classesInCss reads selector classes and ignores comments and strings', () => {
  const css =
    '/* .pathable-gone */ .pathable-a > .pathable-a__b:hover{content:".pathable-str"} .other{}'
  assert.deepEqual(classesInCss(css), new Set(['pathable-a', 'pathable-a__b']))
})

test('attributeNamesIn lists every attribute name, nested ones too', () => {
  assert.deepEqual(
    attributeNamesIn(
      '<div role="x" hidden><button aria-expanded="true"></button></div>',
    ),
    new Set(['role', 'hidden', 'aria-expanded']),
  )
})

test('rootClassesIn reads the classes of top-level elements only', () => {
  assert.deepEqual(
    rootClassesIn('<!-- c --><div class="a b"><p class="c"></p></div>'),
    new Set(['a', 'b']),
  )
})
