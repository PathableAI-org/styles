import { StepIndicator } from '@pathableai/react'

;<StepIndicator
  steps={[
    { label: 'Intake' },
    { label: 'Eligibility' },
    { label: 'Documents' },
    { label: 'Review' },
  ]}
  currentStep={3}
  headingLevel={2}
  statusText={{
    step: 'Step',
    completed: 'completed',
    notCompleted: 'not completed',
    totalSteps: (total) => `of ${total}`,
  }}
  counters="counters"
  align="center"
/>
