import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Plan reviews">
  <Card
    heading="Employment plan review"
    headingLevel={3}
    header="header-first"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/plans/review">
        Start review
        <span className="pathable-sr-only"> of employment plan</span>
      </Button>
    }
  >
    <p>
      Review the steps in your employment plan with your case worker and agree
      what to change before the next quarter.
    </p>
  </Card>
</CardGroup>
