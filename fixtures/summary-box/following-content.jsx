import { List, SummaryBox } from '@pathableai/react'

;<>
  <p className="pathable-paragraph">
    Your employment plan was updated on March 4 by Dana Whitfield.
  </p>
  <SummaryBox heading="What changed" headingLevel={3}>
    <List>
      <li>Job search target raised from 5 to 8 applications a month.</li>
      <li>
        Resume workshop added on{' '}
        <a
          className="pathable-summary-box__link"
          href="/appointments/workshops"
        >
          March 18
        </a>
        .
      </li>
    </List>
  </SummaryBox>
</>
