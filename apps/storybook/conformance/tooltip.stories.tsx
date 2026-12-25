// The tooltip's conformance story: what the behaviour harness's
// `react-tooltip` target loads (packages/behaviour-harness/README.md). It is
// hidden from the docs and the sidebar.
//
// It mounts a real `@pathableai/react` tooltip, and `packages/react/src` holds
// no test-only branch. The example element comes from the generated stories
// file, so it is not repeated here.

import React from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/tooltip.stories'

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

export default {
  title: 'Conformance/tooltip',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so a story page holding one button has a landmark.
      const gutter = document.createElement('main')
      // Room around the button for the tooltip to open above it.
      gutter.style.padding = '5rem 8rem'
      gutter.append(story())
      return gutter
    },
  ],
}

export const Default = {
  name: 'default',
  render: () => mount('default', examples.default),
}
