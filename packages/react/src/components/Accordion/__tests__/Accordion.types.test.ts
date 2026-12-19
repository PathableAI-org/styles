// Demonstration edit for #1512 V-001; closed unmerged.
import { describe, expectTypeOf, it } from 'vitest'
import type { AccordionProps } from '../Accordion'
import type { AccordionItemProps } from '../AccordionItem'

type Base = { headingLevel: 3; children: 'Sections' }
type Item = { id: 'a'; heading: 'Heading'; children: 'Panel' }

describe('AccordionProps types', () => {
  it('accepts a single-open accordion with an ID or null', () => {
    expectTypeOf<Base & { defaultExpanded: 'a' }>().toExtend<AccordionProps>()
    expectTypeOf<Base & { defaultExpanded: null }>().toExtend<AccordionProps>()
    expectTypeOf<
      Base & { expanded: null; onExpandedChange: (id: string | null) => void }
    >().toExtend<AccordionProps>()
  })

  it('accepts a multiple-open accordion with a list of IDs', () => {
    expectTypeOf<
      Base & { multiple: true; defaultExpanded: readonly string[] }
    >().toExtend<AccordionProps>()
    expectTypeOf<
      Base & {
        multiple: true
        expanded: readonly string[]
        onExpandedChange: (ids: readonly string[]) => void
      }
    >().toExtend<AccordionProps>()
  })

  it('accepts bordered and an unset state', () => {
    expectTypeOf<Base & { bordered: true }>().toExtend<AccordionProps>()
    expectTypeOf<Base>().toExtend<AccordionProps>()
  })

  it('refuses a list in single-open mode', () => {
    expectTypeOf<
      Base & { defaultExpanded: readonly string[] }
    >().not.toExtend<AccordionProps>()
  })

  it('refuses a single ID in multiple-open mode', () => {
    expectTypeOf<
      Base & { multiple: true; defaultExpanded: 'a' }
    >().not.toExtend<AccordionProps>()
    expectTypeOf<
      Base & { multiple: true; expanded: 'a' }
    >().not.toExtend<AccordionProps>()
  })

  it('refuses expanded together with defaultExpanded', () => {
    expectTypeOf<
      Base & { expanded: 'a'; defaultExpanded: 'a' }
    >().not.toExtend<AccordionProps>()
  })

  it('refuses the attributes the accordion generates', () => {
    expectTypeOf<
      Base & { 'aria-expanded': true }
    >().not.toExtend<AccordionProps>()
    expectTypeOf<
      Base & { 'aria-controls': 'a' }
    >().not.toExtend<AccordionProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<AccordionProps>()
  })

  it('refuses a missing headingLevel', () => {
    expectTypeOf<{ children: 'Sections' }>().not.toExtend<AccordionProps>()
  })
})

describe('AccordionItemProps types', () => {
  it('accepts an ID, a heading and a panel', () => {
    expectTypeOf<Item>().toExtend<AccordionItemProps>()
  })

  it('refuses the attributes the accordion generates', () => {
    expectTypeOf<
      Item & { 'aria-expanded': true }
    >().not.toExtend<AccordionItemProps>()
    expectTypeOf<
      Item & { 'aria-controls': 'a' }
    >().not.toExtend<AccordionItemProps>()
    expectTypeOf<Item & { hidden: true }>().not.toExtend<AccordionItemProps>()
  })

  it('refuses a missing id', () => {
    expectTypeOf<{
      heading: 'Heading'
      children: 'Panel'
    }>().not.toExtend<AccordionItemProps>()
  })
})
