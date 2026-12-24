// The character count's conformance stories: what the behaviour harness's
// `react-character-count` and `react-character-count-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// They mount real `@pathableai/react` character counts, and
// `packages/react/src` holds no test-only branch. The example element comes
// from the generated stories file, so it is not repeated here.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/character-count.stories'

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

// The example with its value held in a parent, through `value` and
// `onValueChange`.
function Controlled({ element }: { element: React.ReactElement }) {
  const [value, setValue] = useState('')
  return React.cloneElement(element, {
    value,
    onValueChange: setValue,
  } as object)
}

export default {
  title: 'Conformance/character-count',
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

export const ControlledDefault = {
  name: 'controlled default',
  render: () =>
    mount('controlled-default', <Controlled element={examples.default} />),
}
