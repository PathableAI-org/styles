import { SiteAlert } from '@pathableai/react'

;<SiteAlert
  aria-label="Site alert"
  status="emergency"
  heading="Appointment booking is down"
  headingLevel={3}
  textClassName="pathable-paragraph"
>
  Participants cannot book or change appointments right now. Call the intake
  line to schedule while we restore the service.
</SiteAlert>
