import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Workshops">
  <Card
    heading="Digital skills workshop"
    headingLevel={3}
    layout="flag"
    mediaPlacement="inset"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/services/digital-skills">
        Learn more
        <span className="pathable-sr-only">
          {' '}
          about the digital skills workshop
        </span>
      </Button>
    }
  >
    <p>
      Build confidence with email, video calls and online forms in small groups
      led by a tutor.
    </p>
  </Card>
</CardGroup>
