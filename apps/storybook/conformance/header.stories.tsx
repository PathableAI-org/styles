// The header's conformance stories: what the behaviour harness's
// `react-header` and `react-header-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// They mount real `@pathableai/react` headers, and `packages/react/src` holds
// no test-only branch. The example elements come from the generated stories
// file, so they are not repeated here. Every link targets a fragment of the
// story page and the search does not submit: leaving the page is not the
// header's behaviour, and a walk that did would lose the story. The markup
// contract reads no `href` values.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Header } from '@pathableai/react'
import { examples } from '../generated/header.stories'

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

type Props = React.ComponentProps<typeof Header>
type Link = { href: string; label: React.ReactNode }

const local = (link: Link) => ({ ...link, href: `#${link.href.slice(1)}` })

// The example's props, made to stay on the story page.
function stayingProps(element: React.ReactElement): Props {
  const props = element.props as Props
  return {
    ...props,
    logo: { ...props.logo, href: '#home' },
    items: props.items.map((item) => {
      if (item.links) return { ...item, links: item.links.map(local) }
      if (item.columns) {
        return { ...item, columns: item.columns.map((c) => c.map(local)) }
      }
      return local(item)
    }),
    secondaryLinks: props.secondaryLinks?.map(local),
    search: props.search && {
      ...props.search,
      onSubmit: (event: React.SyntheticEvent) => event.preventDefault(),
    },
  } as Props
}

// An example with both its states held in a parent.
function Controlled({ element }: { element: React.ReactElement }) {
  const { defaultOpenSubmenu, defaultMenuOpen, ...props } =
    stayingProps(element)
  const [openSubmenu, setOpenSubmenu] = useState(defaultOpenSubmenu ?? null)
  const [menuOpen, setMenuOpen] = useState(defaultMenuOpen ?? false)
  return (
    <Header
      {...(props as Props)}
      openSubmenu={openSubmenu}
      onOpenSubmenuChange={setOpenSubmenu}
      menuOpen={menuOpen}
      onMenuOpenChange={setMenuOpen}
    />
  )
}

export default {
  title: 'Conformance/header',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // The header beside a `<main>`, so the walks' axe `bypass` rule can
      // decide and the open drawer has a page behind it.
      const page = document.createElement('div')
      const main = document.createElement('main')
      const heading = document.createElement('h1')
      heading.textContent = 'Today'
      main.append(heading)
      page.append(story(), main)
      return page
    },
  ],
}

const uncontrolled = (state: string) => () =>
  mount(state, <Header {...stayingProps(examples[state])} />)

const controlled = (state: string) => () =>
  mount(`controlled-${state}`, <Controlled element={examples[state]} />)

export const Basic = { name: 'basic', render: uncontrolled('basic') }
export const Extended = { name: 'extended', render: uncontrolled('extended') }
export const Megamenu = { name: 'megamenu', render: uncontrolled('megamenu') }
export const TwoSubmenus = {
  name: 'two-submenus',
  render: uncontrolled('two-submenus'),
}

export const ControlledBasic = {
  name: 'controlled basic',
  render: controlled('basic'),
}
export const ControlledExtended = {
  name: 'controlled extended',
  render: controlled('extended'),
}
export const ControlledMegamenu = {
  name: 'controlled megamenu',
  render: controlled('megamenu'),
}
export const ControlledTwoSubmenus = {
  name: 'controlled two-submenus',
  render: controlled('two-submenus'),
}
