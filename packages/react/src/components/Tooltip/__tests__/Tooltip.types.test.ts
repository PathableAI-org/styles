import { describe, expectTypeOf, it } from 'vitest'
import type { TooltipProps } from '../Tooltip'

type Base = { children: 'Save draft'; content: 'Saves your answers' }

describe('TooltipProps types', () => {
  it('accepts a button, its text, a position and button attributes', () => {
    expectTypeOf<Base>().toExtend<TooltipProps>()
    expectTypeOf<
      Base & { position: 'left'; disabled: true; onClick: () => void }
    >().toExtend<TooltipProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-describedby': 'a' }
    >().not.toExtend<TooltipProps>()
    expectTypeOf<Base & { type: 'submit' }>().not.toExtend<TooltipProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<TooltipProps>()
  })

  it('has no open state props, controlled or uncontrolled', () => {
    expectTypeOf<Base & { open: true }>().not.toExtend<TooltipProps>()
    expectTypeOf<Base & { defaultOpen: true }>().not.toExtend<TooltipProps>()
    expectTypeOf<
      Base & { onOpenChange: () => void }
    >().not.toExtend<TooltipProps>()
  })

  it('refuses a missing name or text', () => {
    expectTypeOf<{ content: 'Saves' }>().not.toExtend<TooltipProps>()
    expectTypeOf<{ children: 'Save draft' }>().not.toExtend<TooltipProps>()
  })
})
