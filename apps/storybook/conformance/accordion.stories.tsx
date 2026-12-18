// The accordion's conformance stories: what the behaviour harness's `react`
// and `react-controlled` targets load (packages/behaviour-harness/README.md).
// They are hidden from the docs and the sidebar.
//
// The harness takes a walk configuration (`panels`, `open`) from story args in
// the URL, so the walked accordions are real `@pathableai/react` accordions
// and `packages/react/src` holds no test-only branch. Each example fixes its
// own mode and border, as the canonical fixtures do. The fixture elements come
// from the generated stories file, so no fixture is repeated here.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Accordion, AccordionItem } from '@pathableai/react'
import { examples } from '../generated/accordion.stories'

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

type Configuration = { panels: number; open: number[] }

// A configured accordion: "Section 1" to "Section <panels>", the 1-based
// sections in `open` expanded at first. `controlled` holds the state in a
// parent through `expanded` and `onExpandedChange`.
function Configured({
  panels,
  open,
  multiple,
  bordered,
  controlled,
}: Configuration & {
  multiple: boolean
  bordered: boolean
  controlled: boolean
}) {
  const ids = Array.from(
    { length: panels },
    (_, index) => `section-${index + 1}`,
  )
  const opened = open.map((section) => ids[section - 1])
  const [state, setState] = useState<string | string[] | null>(
    multiple ? opened : (opened[0] ?? null),
  )
  const sections = ids.map((id, index) => (
    <AccordionItem key={id} id={id} heading={`Section ${index + 1}`}>
      <p>The content of section {index + 1}.</p>
    </AccordionItem>
  ))
  const props = { headingLevel: 3 as const, bordered }
  if (!controlled) {
    return multiple ? (
      <Accordion {...props} multiple defaultExpanded={opened}>
        {sections}
      </Accordion>
    ) : (
      <Accordion {...props} defaultExpanded={opened[0]}>
        {sections}
      </Accordion>
    )
  }
  return multiple ? (
    <Accordion
      {...props}
      multiple
      expanded={state as string[]}
      onExpandedChange={setState}
    >
      {sections}
    </Accordion>
  ) : (
    <Accordion
      {...props}
      expanded={state as string | null}
      onExpandedChange={setState}
    >
      {sections}
    </Accordion>
  )
}

// A canonical fixture's accordion with its state held in a parent: the
// fixture's `defaultExpanded` is the first value of `expanded`.
function ControlledFixture({ element }: { element: React.ReactElement }) {
  const props = element.props as {
    multiple?: boolean
    defaultExpanded?: string | string[]
  }
  const [state, setState] = useState<string | string[] | null>(
    props.defaultExpanded ?? (props.multiple ? [] : null),
  )
  return React.cloneElement(element, {
    defaultExpanded: undefined,
    expanded: state,
    onExpandedChange: setState,
  } as object)
}

export default {
  title: 'Conformance/accordion',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      const gutter = document.createElement('div')
      gutter.style.padding = '1.25rem'
      gutter.append(story())
      return gutter
    },
  ],
}

const argTypes = {
  panels: { control: 'number' },
  open: { control: 'object' },
}

const args: Configuration = { panels: 3, open: [] }

// Stories named after the canonical fixtures' states, each fixing its
// example's mode and border: `Configured*` take `panels` and `open`; the
// fixture stories (`Controlled*`) wrap the fixture itself.
// An example's mode and border, read from its fixture element.
const modeOf = (state: string) => {
  const props = examples[state].props as {
    multiple?: boolean
    bordered?: boolean
  }
  return {
    multiple: props.multiple === true,
    bordered: props.bordered === true,
  }
}

const configured =
  (state: string, controlled: boolean) =>
  ({ panels, open }: Configuration) =>
    mount(
      `${controlled ? 'controlled-' : ''}configured-${state}`,
      <Configured
        panels={panels}
        open={open}
        controlled={controlled}
        {...modeOf(state)}
      />,
    )

const controlledFixture = (state: string) => () =>
  mount(`controlled-${state}`, <ControlledFixture element={examples[state]} />)

export const ConfiguredDefault = {
  name: 'configured default',
  argTypes,
  args,
  render: configured('default', false),
}
export const ConfiguredAllCollapsed = {
  name: 'configured all-collapsed',
  argTypes,
  args,
  render: configured('all-collapsed', false),
}
export const ConfiguredMultipleOpen = {
  name: 'configured multiple-open',
  argTypes,
  args,
  render: configured('multiple-open', false),
}
export const ConfiguredBordered = {
  name: 'configured bordered',
  argTypes,
  args,
  render: configured('bordered', false),
}

export const ControlledDefault = {
  name: 'controlled default',
  render: controlledFixture('default'),
}
export const ControlledAllCollapsed = {
  name: 'controlled all-collapsed',
  render: controlledFixture('all-collapsed'),
}
export const ControlledMultipleOpen = {
  name: 'controlled multiple-open',
  render: controlledFixture('multiple-open'),
}
export const ControlledBordered = {
  name: 'controlled bordered',
  render: controlledFixture('bordered'),
}

export const ControlledConfiguredDefault = {
  name: 'controlled configured default',
  argTypes,
  args,
  render: configured('default', true),
}
export const ControlledConfiguredAllCollapsed = {
  name: 'controlled configured all-collapsed',
  argTypes,
  args,
  render: configured('all-collapsed', true),
}
export const ControlledConfiguredMultipleOpen = {
  name: 'controlled configured multiple-open',
  argTypes,
  args,
  render: configured('multiple-open', true),
}
export const ControlledConfiguredBordered = {
  name: 'controlled configured bordered',
  argTypes,
  args,
  render: configured('bordered', true),
}
