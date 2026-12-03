import { describe, expectTypeOf, it } from 'vitest'
import type { StepIndicatorProps } from '../StepIndicator'

type Text = {
  step: 'Step'
  completed: 'completed'
  notCompleted: 'not completed'
  totalSteps: (total: number) => string
}
type Base = {
  steps: readonly [{ label: 'Intake' }, { label: 'Review' }]
  currentStep: 1
  headingLevel: 2
  statusText: Text
}

describe('StepIndicatorProps types', () => {
  it('accepts the required props and each variant value', () => {
    expectTypeOf<Base>().toExtend<StepIndicatorProps>()
    expectTypeOf<
      Base & { counters: 'counters-sm'; align: 'center'; labels: 'no-labels' }
    >().toExtend<StepIndicatorProps>()
    expectTypeOf<
      Base & { labels: 'no-labels' }
    >().toExtend<StepIndicatorProps>()
  })

  it('rejects center without a counters modifier', () => {
    expectTypeOf<
      Base & { align: 'center' }
    >().not.toExtend<StepIndicatorProps>()
    expectTypeOf<
      Base & { counters: 'default'; align: 'center' }
    >().not.toExtend<StepIndicatorProps>()
  })

  it('rejects a missing required prop', () => {
    expectTypeOf<Omit<Base, 'currentStep'>>().not.toExtend<StepIndicatorProps>()
    expectTypeOf<
      Omit<Base, 'headingLevel'>
    >().not.toExtend<StepIndicatorProps>()
    expectTypeOf<Omit<Base, 'statusText'>>().not.toExtend<StepIndicatorProps>()
  })

  it('rejects an empty steps tuple and a heading level outside 2 to 6', () => {
    expectTypeOf<
      Omit<Base, 'steps'> & { steps: readonly [] }
    >().not.toExtend<StepIndicatorProps>()
    expectTypeOf<
      Omit<Base, 'headingLevel'> & { headingLevel: 1 }
    >().not.toExtend<StepIndicatorProps>()
  })

  it('refuses dangerouslySetInnerHTML', () => {
    expectTypeOf<
      Base & { dangerouslySetInnerHTML: { __html: string } }
    >().not.toExtend<StepIndicatorProps>()
  })
})
