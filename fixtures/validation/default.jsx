import { Validation } from '@pathableai/react'

;<Validation
  id="validation-default-code"
  label="Access code"
  hint="The participant enters this code to open their portal."
  name="accessCode"
  heading="Access code requirements"
  headingLevel={3}
  requirements={[
    {
      id: 'uppercase',
      label: 'Use at least one uppercase letter',
      pattern: '[A-Z]',
    },
    { id: 'number', label: 'Use at least one number', pattern: '[0-9]' },
  ]}
/>
