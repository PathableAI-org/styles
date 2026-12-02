import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Workshops">
  <Card
    heading="Job readiness workshop"
    headingLevel={3}
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/workshops/job-readiness">
        Register
        <span className="pathable-sr-only"> for job readiness workshop</span>
      </Button>
    }
  >
    <p>
      A two-hour group session on résumés, interview practice and workplace
      expectations, held every Tuesday.
    </p>
  </Card>
</CardGroup>
