// The banner's conformance stories: what the behaviour harness's
// `react-banner` and `react-banner-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// These mount real `@pathableai/react` Banners, so `packages/react/src` holds
// no test-only branch. The fixture elements come from the generated stories
// file, so no fixture is repeated here.
//
// A controlled banner that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/Banner/__tests__/Banner.test.tsx` ('follows
// expanded and does not change by itself when controlled') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/banner.stories'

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

// A canonical fixture's banner with its state held in a parent: the fixture's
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
  title: 'Conformance/banner',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so the walks' axe `bypass` rule can decide: the Storybook
      // page holds links, and the banner alone gives it no heading or main
      // landmark to skip to. The banner's own region is not one axe counts.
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
export const Expanded = {
  name: 'expanded',
  render: () => mount('expanded', examples['expanded']),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: controlledFixture('default'),
}
export const ControlledExpanded = {
  name: 'controlled expanded',
  render: controlledFixture('expanded'),
}
