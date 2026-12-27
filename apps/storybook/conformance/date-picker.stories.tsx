// The date picker's conformance stories: what the behaviour harness's
// `react-date-picker` and `react-date-picker-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// They mount real `@pathableai/react` date pickers, and `packages/react/src`
// holds no test-only branch. The example elements come from the generated
// stories file, so they are not repeated here.
//
// A controlled field that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/DatePicker/__tests__/DatePicker.test.tsx`
// ('follows value and does not change it by itself') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/date-picker.stories'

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

// An example with its value held in a parent, through `value` and
// `onValueChange`, starting from the example's own value at first.
function Controlled({ element }: { element: React.ReactElement }) {
  const [value, setValue] = useState(
    () => (element.props as { defaultValue?: string }).defaultValue ?? '',
  )
  return React.cloneElement(element, {
    defaultValue: undefined,
    value,
    onValueChange: setValue,
  } as object)
}

export default {
  title: 'Conformance/date-picker',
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

export const DefaultDate = {
  name: 'default date',
  render: () => mount('default-date', examples['default-date']),
}

export const RestrictedRange = {
  name: 'restricted range',
  render: () => mount('restricted-range', examples['restricted-range-closed']),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: () =>
    mount('controlled-default', <Controlled element={examples.default} />),
}

export const ControlledDefaultDate = {
  name: 'controlled default date',
  render: () =>
    mount(
      'controlled-default-date',
      <Controlled element={examples['default-date']} />,
    ),
}

export const ControlledRestrictedRange = {
  name: 'controlled restricted range',
  render: () =>
    mount(
      'controlled-restricted-range',
      <Controlled element={examples['restricted-range-closed']} />,
    ),
}
