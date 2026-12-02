import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Appointments">
  <Card
    heading="Intake appointment"
    headingLevel={3}
    footer={
      <Button href="/appointments/intake">
        Book<span className="pathable-sr-only"> intake appointment</span>
      </Button>
    }
  >
    <p>
      Meet your case worker to review your goals, documents and the supports you
      may qualify for. Allow about 45 minutes.
    </p>
  </Card>
</CardGroup>
