import { Alert, Link } from '@pathableai/react'

;<Alert
  status="error"
  role="alert"
  heading="Error: appointment could not be booked"
  headingLevel={3}
>
  The 2:00 PM slot with Priya Natarajan was taken while you were editing.{' '}
  <Link href="/appointments/new">Choose another time</Link> and try again.
</Alert>
