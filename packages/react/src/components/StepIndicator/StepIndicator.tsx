import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/step-indicator.css'
import '@pathableai/styles/css/sr-only.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The counters axis of the Step indicator component page. */
export type StepIndicatorCounters = 'default' | 'counters' | 'counters-sm'

/** The align axis of the Step indicator component page. */
export type StepIndicatorAlign = 'default' | 'center'

/** The labels axis of the Step indicator component page. */
export type StepIndicatorLabels = 'default' | 'no-labels'

/** One step of the process. */
export type StepIndicatorStep = {
  /** The step's name. The current step's label is also the heading text. */
  label: ReactNode
}

/** The language-dependent text the component cannot infer. */
export type StepIndicatorStatusText = {
  /** The hidden word before the current step number, such as "Step". */
  step: string
  /** The hidden text after a finished step's name, such as "completed". */
  completed: string
  /** The hidden text after an upcoming step's name, such as "not completed". */
  notCompleted: string
  /** The text after the current step number, such as "of 4". */
  totalSteps: (total: number) => string
}

/** The heading level, chosen for the page outline. */
export type StepIndicatorHeadingLevel = 2 | 3 | 4 | 5 | 6

/** `center` needs a counters modifier. */
export type StepIndicatorVariantProps =
  | {
      counters?: 'default'
      align?: 'default'
      labels?: StepIndicatorLabels
    }
  | {
      counters: 'counters' | 'counters-sm'
      align?: StepIndicatorAlign
      labels?: StepIndicatorLabels
    }

export type StepIndicatorProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'dangerouslySetInnerHTML'
> & {
  /** The steps in order. At least one. */
  steps: readonly [StepIndicatorStep, ...StepIndicatorStep[]]
  /** The one-based number of the current step. */
  currentStep: number
  /** The heading level of the current step's heading. */
  headingLevel: StepIndicatorHeadingLevel
  /** The hidden and counter text, in the page's language. */
  statusText: StepIndicatorStatusText
  /** Refused: the component renders the bar and heading itself. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLDivElement>
} & StepIndicatorVariantProps

/**
 * A horizontal progress bar for a multi-step process. It derives each step's
 * state, the hidden status text and the heading from `steps` and
 * `currentStep`. Other `<div>` attributes pass through, except
 * `dangerouslySetInnerHTML`, which is not accepted.
 *
 * @throws {RangeError} When `currentStep` is not a whole number from 1 to the
 * number of steps.
 */
export function StepIndicator({
  steps,
  currentStep,
  headingLevel,
  statusText,
  counters,
  align,
  labels,
  className,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  ...attributes
}: StepIndicatorProps) {
  if (
    !Number.isInteger(currentStep) ||
    currentStep < 1 ||
    currentStep > steps.length
  ) {
    throw new RangeError(
      `StepIndicator currentStep must be a whole number from 1 to ${String(steps.length)}, received ${String(currentStep)}.`,
    )
  }

  const Heading = `h${String(headingLevel)}` as `h${StepIndicatorHeadingLevel}`
  const noLabels = labels === 'no-labels'

  return (
    <div
      {...attributes}
      className={mergeClasses(
        'pathable-step-indicator',
        align === 'center' ? 'pathable-step-indicator--center' : undefined,
        counters === 'counters' || counters === 'counters-sm'
          ? `pathable-step-indicator--${counters}`
          : undefined,
        noLabels ? 'pathable-step-indicator--no-labels' : undefined,
        className,
      )}
    >
      <ol
        className="pathable-step-indicator__segments"
        aria-hidden={noLabels ? true : undefined}
      >
        {steps.map((step, index) => {
          const number = index + 1
          const isCurrent = number === currentStep
          return (
            <li
              key={index}
              className={mergeClasses(
                'pathable-step-indicator__segment',
                number < currentStep
                  ? 'pathable-step-indicator__segment--complete'
                  : undefined,
                isCurrent
                  ? 'pathable-step-indicator__segment--current'
                  : undefined,
              )}
              aria-current={isCurrent && !noLabels ? 'step' : undefined}
            >
              <span className="pathable-step-indicator__segment-label">
                {step.label}
                {isCurrent ? null : (
                  <>
                    {' '}
                    <span className="pathable-sr-only">
                      {number < currentStep
                        ? statusText.completed
                        : statusText.notCompleted}
                    </span>
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="pathable-step-indicator__header">
        <Heading className="pathable-step-indicator__heading">
          <span className="pathable-step-indicator__heading-counter">
            <span className="pathable-sr-only">{statusText.step}</span>{' '}
            <span className="pathable-step-indicator__current-step">
              {currentStep}
            </span>{' '}
            <span className="pathable-step-indicator__total-steps">
              {statusText.totalSteps(steps.length)}
            </span>
          </span>{' '}
          <span className="pathable-step-indicator__heading-text">
            {steps[currentStep - 1]?.label}
          </span>
        </Heading>
      </div>
    </div>
  )
}
