import { Alert, Link } from '@pathableai/react'

;<Alert
  status="emergency"
  role="alert"
  heading="Emergency: intake office closed today"
  headingLevel={3}
  textClassName="pathable-paragraph"
>
  The downtown office is closed because of a power outage. All in-person
  appointments today are moved to phone calls.{' '}
  <Link href="/appointments">Check your appointment</Link> for the new call
  time.
</Alert>
