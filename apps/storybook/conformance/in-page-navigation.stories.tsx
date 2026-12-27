// The in-page navigation's conformance stories: what the behaviour harness's
// `react-in-page-navigation` and `react-in-page-navigation-controlled` targets
// load (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// These mount real `@pathableai/react` InPageNavigations, so
// `packages/react/src` holds no test-only branch. The fixture elements come from
// the generated stories file, so no fixture is repeated here.
//
// A controlled navigation that falls back to its own state looks the same under
// a parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/InPageNavigation/__tests__/InPageNavigation.test.tsx`
// ('reports a change but shows current when controlled') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/in-page-navigation.stories'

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

// A canonical fixture's navigation with its state held in a parent: the first
// section is the first value of `current`, as it is of the component's own state.
function ControlledFixture({ element }: { element: React.ReactElement }) {
  const props = element.props as { sections: { id: string }[] }
  const [current, setCurrent] = useState(props.sections[0].id)
  return React.cloneElement(element, {
    current,
    onCurrentChange: setCurrent,
  } as object)
}

const controlledFixture = (state: string) => () =>
  mount(`controlled-${state}`, <ControlledFixture element={examples[state]} />)

export default {
  title: 'Conformance/in-page-navigation',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so the walks' axe `bypass` rule can decide, and as the
      // page a consumer puts the component in.
      const main = document.createElement('main')
      main.append(story())
      // The rest of a page after the content, as a consumer's page has: a
      // footer with a control, so that Tab from a section heading reaches it
      // instead of leaving the document, and a viewport's height of space,
      // so that every section heading can scroll to the top. The control is
      // a plain button, so pressing it changes nothing the walk observes.
      const footer = document.createElement('footer')
      footer.style.paddingBlockEnd = '100vh'
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = 'Page feedback'
      footer.append(button)
      const page = document.createElement('div')
      page.append(main, footer)
      return page
    },
  ],
}

export const Default = {
  name: 'default',
  render: () => mount('default', examples['default']),
}
export const Nested = {
  name: 'nested',
  render: () => mount('nested', examples['nested']),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: controlledFixture('default'),
}
export const ControlledNested = {
  name: 'controlled nested',
  render: controlledFixture('nested'),
}
