// The banner's conformance stories: what the behaviour harness's
// `react-banner` and `react-banner-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// The banner's generated stories render the HTML fixtures, so these mount real
// `@pathableai/react` Banners, and `packages/react/src` holds no test-only
// branch. Each element repeats the JSX of the fixture it is named after
// (`fixtures/banner/default.jsx` and `expanded.jsx`).

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Banner } from '@pathableai/react'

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

// A banner whose state a parent holds, through `expanded` and
// `onExpandedChange`.
function Controlled({ initial }: { initial: boolean }) {
  const [expanded, setExpanded] = useState(initial)
  return <Banner expanded={expanded} onExpandedChange={setExpanded} />
}

export default {
  title: 'Conformance/banner',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
}

export const Default = {
  name: 'default',
  render: () => mount('default', <Banner />),
}
export const Expanded = {
  name: 'expanded',
  render: () => mount('expanded', <Banner defaultExpanded />),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: () => mount('controlled-default', <Controlled initial={false} />),
}
export const ControlledExpanded = {
  name: 'controlled expanded',
  render: () => mount('controlled-expanded', <Controlled initial />),
}
