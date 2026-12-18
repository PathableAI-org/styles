/**
 * The pure helpers that map markup to the CSS modules it needs, from the
 * manifest @pathableai/styles writes to dist/css/manifest.json.
 */

import { parseFragment } from 'parse5'

/** Every class in a `class` attribute of an element in the markup. */
export function classesIn(html) {
  const classes = new Set()
  const visit = (node) => {
    for (const attr of node.attrs ?? []) {
      if (attr.name !== 'class') continue
      for (const name of attr.value.split(/\s+/u)) if (name) classes.add(name)
    }
    for (const child of node.childNodes ?? []) visit(child)
    if (node.content) visit(node.content)
  }
  visit(parseFragment(html))
  return classes
}

/**
 * The `pathable-` classes in the selectors of a stylesheet's CSS text:
 * comments and strings are stripped first, so a class named in either is not
 * counted.
 */
export function classesInCss(css) {
  const bare = css
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\])*\1/gu, '""')
  return new Set(
    [...bare.matchAll(/\.(pathable-[\w-]*)/gu)].map((match) => match[1]),
  )
}

/** Every attribute name on an element in the markup. */
export function attributeNamesIn(html) {
  const names = new Set()
  const visit = (node) => {
    for (const attr of node.attrs ?? []) names.add(attr.name)
    for (const child of node.childNodes ?? []) visit(child)
    if (node.content) visit(node.content)
  }
  visit(parseFragment(html))
  return names
}

/**
 * The classes of the markup's top-level elements, from which a component
 * checks that a fixture's top-level element carries its root class.
 */
export function rootClassesIn(html) {
  const classes = new Set()
  for (const node of parseFragment(html).childNodes) {
    for (const attr of node.attrs ?? []) {
      if (attr.name !== 'class') continue
      for (const name of attr.value.split(/\s+/u)) if (name) classes.add(name)
    }
  }
  return classes
}

/** A Map from each class a module owns to that module's name. */
export function classOwners(manifest) {
  const owners = new Map()
  for (const { name, classes } of manifest.modules) {
    for (const cls of classes) owners.set(cls, name)
  }
  return owners
}

/**
 * The module names a fixture needs, in manifest order: the owners of its
 * `pathable-*` classes, closed over `requires`, plus base and utilities.
 * Classes no module defines are ignored (the contract check reports them).
 */
export function modulesFor(html, manifest) {
  const owners = classOwners(manifest)
  const byName = new Map(
    manifest.modules.map((module) => [module.name, module]),
  )
  const needed = new Set(['base', 'utilities'])
  const pending = [...classesIn(html)]
    .filter((name) => name.startsWith('pathable-'))
    .map((name) => owners.get(name))
    .filter(Boolean)
  while (pending.length > 0) {
    const name = pending.pop()
    if (needed.has(name) && name !== 'base' && name !== 'utilities') continue
    needed.add(name)
    for (const required of byName.get(name)?.requires ?? []) {
      if (!needed.has(required)) pending.push(required)
    }
  }
  return manifest.modules
    .map((module) => module.name)
    .filter((name) => needed.has(name))
}
