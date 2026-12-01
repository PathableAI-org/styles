import { ProcessList } from '@pathableai/react'

;<ProcessList
  headingLevel={2}
  items={[
    {
      heading: 'Gather your documents',
      description: (
        <p>
          Collect your pay stubs, lease and identification before your visit.
        </p>
      ),
    },
    {
      heading: 'Book an appointment',
      description: (
        <p>Choose a time that works around your shifts and transport.</p>
      ),
    },
    {
      heading: 'Review your plan',
      description: <p>Your case worker goes through each step with you.</p>,
    },
  ]}
/>
