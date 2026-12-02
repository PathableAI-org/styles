import { Button, Card, CardGroup, Prose } from '@pathableai/react'

;<Prose as="section">
  <h2 id="card-inside-prose-heading">Our services</h2>
  <p>Choose the support that fits where you are in your search.</p>
  <CardGroup aria-labelledby="card-inside-prose-heading">
    <Card
      heading="Job coaching"
      headingLevel={3}
      footer={
        <Button href="/services/job-coaching">
          Learn more
          <span className="pathable-sr-only"> about job coaching</span>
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
  </CardGroup>
</Prose>
