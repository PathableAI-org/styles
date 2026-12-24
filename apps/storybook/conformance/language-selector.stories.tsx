// The language selector's conformance stories: what the behaviour harness's
// `react-language-selector` and `react-language-selector-controlled` targets
// load (packages/behaviour-harness/README.md). They are hidden from the docs
// and the sidebar.
//
// These mount real `@pathableai/react` LanguageSelectors, so
// `packages/react/src` holds no test-only branch. The fixture elements come
// from the generated stories file, so no fixture is repeated here.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/language-selector.stories'

// One React root per story: mounting a story again unmounts its previous root.
const roots = new Map<string, Root>()

// Mounts the element with React and returns the element Storybook shows.
const mount = (key: string, element: React.ReactElement) => {
  roots.get(key)?.unmount()
  const container = document.createElement('div')
  const root = createRoot(container)
  roots.set(key, root)
  flushSync(() => root.render(element))
  return container
}

// A canonical fixture's language selector with its state held in a parent: the fixture's
// `defaultExpanded` is the first value of `expanded`.
function ControlledFixture({ element }: { element: React.ReactElement }) {
  const props = element.props as { defaultExpanded?: boolean }
  const [expanded, setExpanded] = useState(props.defaultExpanded ?? false)
  return React.cloneElement(element, {
    defaultExpanded: undefined,
    expanded,
    onExpandedChange: setExpanded,
  } as object)
}

const controlledFixture = (state: string) => () =>
  mount(`controlled-${state}`, <ControlledFixture element={examples[state]} />)

export default {
  title: 'Conformance/language-selector',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so the walks' axe `bypass` rule can decide: the Storybook
      // page holds links, and the selector alone gives it no heading or main
      // landmark to skip to.
      const main = document.createElement('main')
      main.append(story())
      return main
    },
  ],
}

export const Default = {
  name: 'default',
  render: () => mount('default', examples['default']),
}
export const Open = {
  name: 'open',
  render: () => mount('open', examples['open']),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: controlledFixture('default'),
}
export const ControlledOpen = {
  name: 'controlled open',
  render: controlledFixture('open'),
}
