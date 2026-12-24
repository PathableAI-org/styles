// The validation component's conformance story: what the behaviour harness's
// `react-validation-controlled` target loads
// (packages/behaviour-harness/README.md). It is hidden from the docs and the
// sidebar.
//
// It wraps the `default` fixture's element, from the generated stories file, in
// a parent that holds `value`, so `packages/react/src` holds no test-only
// branch.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/validation.stories'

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

// The fixture's field with its value held here, through `value` and
// `onValueChange`.
function Controlled({ element }: { element: React.ReactElement }) {
  const [value, setValue] = useState('')
  return React.cloneElement(element, {
    value,
    onValueChange: setValue,
  } as object)
}

export default {
  title: 'Conformance/validation',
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

export const ControlledDefault = {
  name: 'controlled default',
  render: () =>
    mount('controlled-default', <Controlled element={examples.default} />),
}
