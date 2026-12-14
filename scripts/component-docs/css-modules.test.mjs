import assert from 'node:assert/strict'
import { test } from 'node:test'

import { classOwners, modulesFor } from './css-modules.mjs'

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
