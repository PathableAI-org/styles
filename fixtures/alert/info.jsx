import { Alert, Link } from '@pathableai/react'

;<Alert
  as="section"
  status="info"
  aria-label="Orientation schedule"
  heading="Information: orientation moved to Thursday"
  headingLevel={3}
>
  The employment readiness orientation for new participants now starts at 10:00
  AM. Review the <Link href="/orientation/schedule">updated schedule</Link>{' '}
  before you confirm attendance.
</Alert>
