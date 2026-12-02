import { Collection, Link } from '@pathableai/react'

;<Collection
  aria-label="Upcoming events"
  headingLevel={3}
  items={[
    {
      date: { dateTime: '2026-12-02', month: 'Dec', day: '2' },
      heading: (
        <Link href="/appointments/intake-assessment">Intake assessment</Link>
      ),
      description:
        'With Priya Raman, 9:30 am. Bring photo identification and your benefits letter.',
    },
    {
      date: { dateTime: '2026-12-09', month: 'Dec', day: '9' },
      heading: (
        <Link href="/appointments/employment-plan-review">
          Employment plan review
        </Link>
      ),
      description:
        'With Marcus Bell, 2:00 pm. Review your goals and agree your next steps.',
    },
  ]}
/>
