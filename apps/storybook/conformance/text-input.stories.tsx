// The password toggle's conformance stories: what the behaviour harness's
// `react-text-input` and `react-text-input-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// TextInput's generated stories render the HTML fixtures, so these mount real
// `@pathableai/react` TextInputs, and `packages/react/src` holds no test-only
// branch. Each element repeats the JSX of `fixtures/text-input/password.jsx`.
//
// A controlled toggle that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/TextInput/__tests__/TextInputPasswordToggle.test.tsx`
// ('follows passwordShown and reports each press') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { TextInput } from '@pathableai/react'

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

// A field whose shown state a parent holds, through `passwordShown` and
// `onPasswordShownChange`.
function Controlled() {
  const [shown, setShown] = useState(false)
  return (
    <TextInput
      label="Password"
      name="password"
      type="password"
      autoComplete="current-password"
      passwordToggle
      passwordShown={shown}
      onPasswordShownChange={setShown}
    />
  )
}

export default {
  title: 'Conformance/text-input',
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

export const Password = {
  name: 'password',
  render: () =>
    mount(
      'password',
      <TextInput
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        passwordToggle
      />,
    ),
}

export const ControlledPassword = {
  name: 'controlled password',
  render: () => mount('controlled-password', <Controlled />),
}
