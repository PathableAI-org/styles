import { Link, List, SiteAlert } from '@pathableai/react'

;<SiteAlert
  aria-label="Site alert"
  status="emergency"
  heading="Service disruptions today"
  headingLevel={3}
  list={
    <List>
      <li>
        Appointment booking is down. Call the{' '}
        <Link href="/contact/intake">intake line</Link> to schedule.
      </li>
      <li>Document uploads are slow and may time out.</li>
      <li>Offices stay open for walk-ins until 5:00 PM.</li>
    </List>
  }
/>
