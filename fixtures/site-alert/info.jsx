import { Link, SiteAlert } from '@pathableai/react'

;<SiteAlert
  aria-label="Site alert"
  status="info"
  heading="Scheduled maintenance on Sunday"
  headingLevel={3}
>
  Case management will be unavailable from 11:00 PM to 1:00 AM. Save your work
  and read the <Link href="/status/maintenance">maintenance details</Link>.
</SiteAlert>
