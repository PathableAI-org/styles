// The toggle Button's conformance stories: what the behaviour harness's
// `react-button` and `react-button-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// Button's generated stories render the HTML fixtures, so these mount real
// `@pathableai/react` Buttons, and `packages/react/src` holds no test-only
// branch. Each element repeats the JSX of the fixture it is named after
// (`fixtures/button/toggle.jsx` and `toggle-pressed.jsx`).
//
// A controlled toggle that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/Button/__tests__/Button.test.tsx` ('follows
// pressed and does not change by itself') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Button } from '@pathableai/react'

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

// A toggle whose state a parent holds, through `pressed` and
// `onPressedChange`.
function Controlled({ initial }: { initial: boolean }) {
  const [pressed, setPressed] = useState(initial)
  return (
    <Button type="button" pressed={pressed} onPressedChange={setPressed}>
      Mute notifications
    </Button>
  )
}

export default {
  title: 'Conformance/button',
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

export const Toggle = {
  name: 'toggle',
  render: () =>
    mount(
      'toggle',
      <Button type="button" defaultPressed={false}>
        Mute notifications
      </Button>,
    ),
}
export const TogglePressed = {
  name: 'toggle-pressed',
  render: () =>
    mount(
      'toggle-pressed',
      <Button type="button" defaultPressed>
        Mute notifications
      </Button>,
    ),
}

export const ControlledToggle = {
  name: 'controlled toggle',
  render: () => mount('controlled-toggle', <Controlled initial={false} />),
}
export const ControlledTogglePressed = {
  name: 'controlled toggle-pressed',
  render: () => mount('controlled-toggle-pressed', <Controlled initial />),
}
