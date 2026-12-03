import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { StepIndicator } from '../StepIndicator'
import type { StepIndicatorProps } from '../StepIndicator'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): StepIndicatorProps {
  return props as unknown as StepIndicatorProps
}

const statusText = {
  step: 'Step',
  completed: 'completed',
  notCompleted: 'not completed',
  totalSteps: (total: number) => `of ${total}`,
}
const steps = [
  { label: 'Intake' },
  { label: 'Eligibility' },
  { label: 'Documents' },
] as const

function setup(currentStep: number, extra: object = {}) {
  const { container } = render(
    <StepIndicator
      steps={steps}
      currentStep={currentStep}
      headingLevel={2}
      statusText={statusText}
      {...extra}
    />,
  )
  const segments = Array.from(container.querySelectorAll('li'))
  return { container, segments }
}

describe('StepIndicator', () => {
  it.each([0, steps.length + 1, 1.5])(
    'throws a RangeError for currentStep %s',
    (currentStep) => {
      expect(() => setup(currentStep)).toThrow(RangeError)
    },
  )

  it('marks the first step current and the rest upcoming', () => {
    const { container, segments } = setup(1)
    expect(segments[0]?.className).toContain('segment--current')
    expect(segments[0]?.getAttribute('aria-current')).toBe('step')
    expect(
      container.querySelector('.pathable-step-indicator__segment--complete'),
    ).toBeNull()
    for (const li of segments.slice(1)) {
      expect(li.textContent).toContain('not completed')
      expect(li.hasAttribute('aria-current')).toBe(false)
    }
  })

  it('marks earlier steps complete when the last step is current', () => {
    const { container, segments } = setup(steps.length)
    for (const li of segments.slice(0, -1)) {
      expect(li.className).toContain('segment--complete')
      expect(li.textContent).toContain('completed')
      expect(li.textContent).not.toContain('not completed')
    }
    expect(segments.at(-1)?.className).toContain('segment--current')
    expect(
      container.querySelector('.pathable-step-indicator__heading-text')
        ?.textContent,
    ).toBe('Documents')
    expect(
      container.querySelector('.pathable-step-indicator__total-steps')
        ?.textContent,
    ).toBe('of 3')
  })

  it('hides the list and drops aria-current with no-labels', () => {
    const { container } = setup(2, { labels: 'no-labels' })
    expect(container.querySelector('ol')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(container.querySelector('[aria-current]')).toBeNull()
  })

  it('merges className on the root div', () => {
    const { container } = setup(1, { className: 'margin-top-2' })
    const root = container.firstElementChild
    expect(root?.tagName).toBe('DIV')
    expect(root?.className).toBe('pathable-step-indicator margin-top-2')
  })
})

describe('StepIndicator dangerouslySetInnerHTML', () => {
  it('never carries passed dangerouslySetInnerHTML', () => {
    const { container } = render(
      <StepIndicator
        {...untyped({
          steps,
          currentStep: 1,
          headingLevel: 2,
          statusText,
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    const root = container.firstElementChild
    expect(root?.querySelector('b')).toBeNull()
    expect(root?.querySelector('h2')?.textContent).toContain('Intake')
  })
})
