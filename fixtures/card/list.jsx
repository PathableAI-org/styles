import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Services">
  <Card
    heading="Job coaching"
    headingLevel={3}
    footer={
      <Button href="/services/job-coaching">
        Learn more<span className="pathable-sr-only"> about job coaching</span>
      </Button>
    }
  >
    <p>Weekly sessions to plan your search and practise interviews.</p>
  </Card>
  <Card
    heading="Benefits counselling"
    headingLevel={3}
    footer={
      <Button href="/services/benefits-counselling">
        Learn more
        <span className="pathable-sr-only"> about benefits counselling</span>
      </Button>
    }
  >
    <p>Understand how work income changes the benefits you receive.</p>
  </Card>
  <Card
    heading="Supported housing"
    headingLevel={3}
    footer={
      <Button href="/services/supported-housing">
        Learn more
        <span className="pathable-sr-only"> about supported housing</span>
      </Button>
    }
  >
    <p>Help finding and keeping a home near your work or training.</p>
  </Card>
</CardGroup>
