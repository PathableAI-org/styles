// The file input's conformance stories: what the behaviour harness's
// `react-file-input` target loads (packages/behaviour-harness/README.md). They
// are hidden from the docs and the sidebar.
//
// They mount real `@pathableai/react` file inputs, and `packages/react/src`
// holds no test-only branch. The example elements come from the generated
// stories file, so they are not repeated here.

import React from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/file-input.stories'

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
  title: 'Conformance/file-input',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so a story page holding one field has a landmark.
      const gutter = document.createElement('main')
      gutter.style.padding = '1.25rem'
      gutter.append(story())
      return gutter
    },
  ],
}

export const Default = {
  name: 'default',
  render: () => mount('default', examples.default),
}

export const Multiple = {
  name: 'multiple',
  render: () => mount('multiple', examples.multiple),
}

export const AcceptedTypes = {
  name: 'accepted-types',
  render: () => mount('accepted-types', examples['accepted-types']),
}
