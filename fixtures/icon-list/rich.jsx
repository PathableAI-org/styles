import { IconList } from '@pathableai/react'

;<IconList
  aria-label="Before the first appointment"
  headingLevel={3}
  items={[
    {
      icon: 'check_circle',
      title: 'Bring your documents.',
      content: (
        <p>
          Bring photo identification and your most recent pay stub so your case
          worker can complete your intake in one visit.
        </p>
      ),
    },
    {
      icon: 'schedule',
      title: 'Arrive ten minutes early.',
      content: (
        <p>
          Check in at the front desk. If you need to reschedule, call your case
          worker at least one day ahead.
        </p>
      ),
    },
    {
      icon: 'help',
      title: 'Ask about support services.',
      content: (
        <p>
          Transportation, child care and training funds may be available while
          you search for work.
        </p>
      ),
    },
  ]}
/>
