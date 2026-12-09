import { Button, Card, CardGroup } from '@pathableai/react'

;<div className="pathable-dark-background padding-y-2">
  <CardGroup aria-label="Dark surface appointments">
    <Card
      heading="Orientation session"
      headingLevel={3}
      footer={
        <Button href="/appointments/orientation">
          Reserve<span className="pathable-sr-only"> orientation session</span>
        </Button>
      }
    >
      <p>
        Join a group session to learn what the center offers, how to book
        services and who to contact with questions.{' '}
        <span>Allow about an hour.</span>
      </p>
    </Card>
  </CardGroup>
</div>
