import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Services">
  <Card
    heading="Supported employment services"
    headingLevel={3}
    layout="flag"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/services/supported-employment">
        Learn more
        <span className="pathable-sr-only">
          {' '}
          about supported employment services
        </span>
      </Button>
    }
  >
    <p>
      One-to-one coaching to help you find, start and keep a job that fits your
      skills and your schedule.
    </p>
  </Card>
</CardGroup>
