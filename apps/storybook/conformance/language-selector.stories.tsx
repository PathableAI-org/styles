// The language selector's conformance stories: what the behaviour harness's
// `react-language-selector` and `react-language-selector-controlled` targets
// load (packages/behaviour-harness/README.md). They are hidden from the docs
// and the sidebar.
//
// These mount real `@pathableai/react` LanguageSelectors, so
// `packages/react/src` holds no test-only branch. The fixture elements come
// from the generated stories file, so no fixture is repeated here, except
// that every language link targets a fragment of the story page, as the
// Footer's conformance stories do: following a language link is not the
// selector's behaviour, and a walk that pressed Enter on one would otherwise
// leave the story and lose focus. The markup contract reads no `href` values.
//
// A controlled selector that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/LanguageSelector/__tests__/LanguageSelector.test.tsx`
// ('follows expanded and does not change by itself when controlled') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { examples } from '../generated/language-selector.stories'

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

type Language = { href: string; lang: string }

// The fixture's element with each language link pointing at a fragment of
// the story page.
const onPage = (element: React.ReactElement) => {
  const props = element.props as { languages: readonly Language[] }
  return React.cloneElement(element, {
    languages: props.languages.map((language) => ({
      ...language,
      href: `#${language.lang}`,
    })),
  } as object)
}

// A canonical fixture's language selector with its state held in a parent: the fixture's
// `defaultExpanded` is the first value of `expanded`.
function ControlledFixture({ element }: { element: React.ReactElement }) {
  const props = element.props as { defaultExpanded?: boolean }
  const [expanded, setExpanded] = useState(props.defaultExpanded ?? false)
  return React.cloneElement(element, {
    defaultExpanded: undefined,
    expanded,
    onExpandedChange: setExpanded,
  } as object)
}

const controlledFixture = (state: string) => () =>
  mount(
    `controlled-${state}`,
    <ControlledFixture element={onPage(examples[state])} />,
  )

export default {
  title: 'Conformance/language-selector',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so the walks' axe `bypass` rule can decide: the Storybook
      // page holds links, and the selector alone gives it no heading or main
      // landmark to skip to.
      const main = document.createElement('main')
      main.append(story())
      return main
    },
  ],
}

export const Default = {
  name: 'default',
  render: () => mount('default', onPage(examples['default'])),
}
export const Open = {
  name: 'open',
  render: () => mount('open', onPage(examples['open'])),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: controlledFixture('default'),
}
export const ControlledOpen = {
  name: 'controlled open',
  render: controlledFixture('open'),
}
