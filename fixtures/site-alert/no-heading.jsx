import { Link, SiteAlert } from '@pathableai/react'

;<SiteAlert
  aria-label="Site alert"
  status="emergency"
  headingVariant="no-heading"
>
  <strong>Offices closed Monday.</strong> All appointments are moved to phone
  calls until the weather clears.{' '}
  <Link href="/status/closures">See closures</Link>.
</SiteAlert>
