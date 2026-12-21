import { describe, expectTypeOf, it } from 'vitest'
import type { ControllableStateProps } from '../controllable-state'

type Shape = {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (value: boolean) => void
}
type Props = ControllableStateProps<
  Shape,
  'defaultOpen',
  'open',
  'onOpenChange'
>

describe('ControllableStateProps types', () => {
  it('accepts no state prop, an uncontrolled one or a controlled one', () => {
    expectTypeOf<{ onOpenChange: (value: boolean) => void }>().toExtend<Props>()
    expectTypeOf<{ defaultOpen: true }>().toExtend<Props>()
    expectTypeOf<{
      open: true
      onOpenChange: (value: boolean) => void
    }>().toExtend<Props>()
  })

  it('refuses a controlled and an uncontrolled prop together', () => {
    expectTypeOf<{ open: true; defaultOpen: true }>().not.toExtend<Props>()
  })

  it('refuses a value of the wrong type', () => {
    expectTypeOf<{ open: 'yes' }>().not.toExtend<Props>()
  })
})
