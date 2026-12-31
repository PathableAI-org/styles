import { expect, it } from '@effect/vitest'

import {
  attributeNamesIn,
  classOwners,
  classesInCss,
  modulesFor,
  rootClassesIn,
} from './css-modules.ts'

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

it('classOwners maps each class to its module', () => {
  expect([...classOwners(manifest)]).toStrictEqual([
    ['pathable-icon', 'icon'],
    ['pathable-icon-list', 'icon-list'],
    ['pathable-tag', 'tag'],
    ['pathable-margin-2', 'utilities'],
  ])
})

it('modulesFor closes over requires and keeps manifest order', () => {
  expect(
    modulesFor('<ul class="pathable-icon-list app-x"></ul>', manifest),
  ).toStrictEqual(['base', 'icon', 'icon-list', 'utilities'])
})

it('modulesFor always includes base and utilities and ignores unknown classes', () => {
  expect(
    modulesFor('<p class="pathable-unknown"></p>', manifest),
  ).toStrictEqual(['base', 'utilities'])
})

it('classesInCss reads selector classes and ignores comments and strings', () => {
  const css =
    '/* .pathable-gone */ .pathable-a > .pathable-a__b:hover{content:".pathable-str"} .other{}'
  expect(classesInCss(css)).toStrictEqual(
    new Set(['pathable-a', 'pathable-a__b']),
  )
})

it('attributeNamesIn lists every attribute name, nested ones too', () => {
  expect(
    attributeNamesIn(
      '<div role="x" hidden><button aria-expanded="true"></button></div>',
    ),
  ).toStrictEqual(new Set(['role', 'hidden', 'aria-expanded']))
})

it('rootClassesIn reads the classes of top-level elements only', () => {
  expect(
    rootClassesIn('<!-- c --><div class="a b"><p class="c"></p></div>'),
  ).toStrictEqual(new Set(['a', 'b']))
})
