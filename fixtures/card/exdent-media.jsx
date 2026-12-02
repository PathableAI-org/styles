import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Events">
  <Card
    heading="Career fair this Thursday"
    headingLevel={3}
    mediaPlacement="exdent"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/events/career-fair">
        See details<span className="pathable-sr-only"> for career fair</span>
      </Button>
    }
  >
    <p>
      More than 30 local employers are hiring. Bring copies of your résumé and
      your employment plan.
    </p>
  </Card>
</CardGroup>
