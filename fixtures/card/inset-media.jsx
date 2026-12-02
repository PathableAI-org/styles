import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Classes">
  <Card
    heading="Digital skills class"
    headingLevel={3}
    mediaPlacement="inset"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/classes/digital-skills">
        Join<span className="pathable-sr-only"> digital skills class</span>
      </Button>
    }
  >
    <p>
      Learn to use email, video calls and online forms with a small group and a
      trainer on hand.
    </p>
  </Card>
</CardGroup>
