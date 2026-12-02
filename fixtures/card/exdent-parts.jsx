import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Reports">
  <Card
    heading="Quarterly progress summary"
    headingLevel={3}
    exdentParts
    footer={
      <Button href="/summaries/quarterly">
        Read summary<span className="pathable-sr-only"> for the quarter</span>
      </Button>
    }
  >
    <p>
      Your coach has summarised your goals, attendance and next steps for the
      quarter.
    </p>
  </Card>
</CardGroup>
