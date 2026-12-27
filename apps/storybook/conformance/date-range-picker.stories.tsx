// The date range picker's conformance stories: what the behaviour harness's
// `react-date-range-picker` and `react-date-range-picker-controlled` targets
// load (packages/behaviour-harness/README.md). They are hidden from the docs
// and the sidebar.
//
// They mount real `@pathableai/react` date range pickers, and
// `packages/react/src` holds no test-only branch. The example elements come
// from the generated stories file, so they are not repeated here.
//
// A controlled field that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/DateRangePicker/__tests__/DateRangePicker.test.tsx`
// ('shows the dates the application holds, and limits by them') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/date-range-picker.stories'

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

// An example with both values held in a parent, starting from the example's own
// values at first.
function Controlled({ element }: { element: React.ReactElement }) {
  const initial = element.props as {
    defaultStartValue?: string
    defaultEndValue?: string
  }
  const [startValue, setStartValue] = useState(
    () => initial.defaultStartValue ?? '',
  )
  const [endValue, setEndValue] = useState(() => initial.defaultEndValue ?? '')
  return React.cloneElement(element, {
    defaultStartValue: undefined,
    defaultEndValue: undefined,
    startValue,
    onStartValueChange: setStartValue,
    endValue,
    onEndValueChange: setEndValue,
  } as object)
}

export default {
  title: 'Conformance/date-range-picker',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so a story page holding two fields has a landmark.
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

export const BothDates = {
  name: 'both dates',
  render: () => mount('both-dates', examples['both-dates']),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: () =>
    mount('controlled-default', <Controlled element={examples.default} />),
}

export const ControlledBothDates = {
  name: 'controlled both dates',
  render: () =>
    mount(
      'controlled-both-dates',
      <Controlled element={examples['both-dates']} />,
    ),
}
