// The modal's conformance stories: what the behaviour harness's `react-modal`
// and `react-modal-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and the
// sidebar.
//
// Each mounts a closed example's element, from the generated stories file, as
// it is or in a parent that holds `open`, so `packages/react/src` holds no
// test-only branch.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/modal.stories'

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

// A closed example's modal with its state held here, through `open` and
// `onOpenChange`.
function Controlled({ element }: { element: React.ReactElement }) {
  const [open, setOpen] = useState(false)
  return React.cloneElement(element, {
    open,
    onOpenChange: setOpen,
  } as object)
}

const controlled = (state: string) => () =>
  mount(`controlled-${state}`, <Controlled element={examples[state]} />)

export default {
  title: 'Conformance/modal',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so a story page holding one button has a landmark.
      const gutter = document.createElement('main')
      gutter.style.padding = '1.25rem'
      gutter.append(story())
      return gutter
    },
  ],
}

export const Closed = {
  name: 'closed',
  render: () => mount('closed', examples.closed),
}

export const ForcedActionClosed = {
  name: 'forced action closed',
  render: () => mount('forced-action-closed', examples['forced-action-closed']),
}

export const ControlledClosed = {
  name: 'controlled closed',
  render: controlled('closed'),
}

export const ControlledForcedActionClosed = {
  name: 'controlled forced action closed',
  render: controlled('forced-action-closed'),
}
