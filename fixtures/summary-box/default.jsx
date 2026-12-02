import { List, SummaryBox } from '@pathableai/react'

;<SummaryBox heading="Before the intake appointment" headingLevel={3}>
  <List>
    <li>
      Bring photo identification and your most recent{' '}
      <a
        className="pathable-summary-box__link"
        href="/documents/benefits-letter"
      >
        benefits letter
      </a>
      .
    </li>
    <li>
      Your case worker will review your{' '}
      <a className="pathable-summary-box__link" href="/plans/employment">
        employment plan
      </a>{' '}
      with you.
    </li>
    <li>
      To change the time, call the office at least one day ahead or{' '}
      <a className="pathable-summary-box__link" href="/appointments/reschedule">
        reschedule online
      </a>
      .
    </li>
  </List>
</SummaryBox>
