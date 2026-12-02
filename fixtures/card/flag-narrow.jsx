import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup className="maxw-mobile" aria-label="Support groups">
  <Card
    heading="Peer support groups"
    headingLevel={3}
    layout="flag"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/services/peer-support">
        Learn more
        <span className="pathable-sr-only"> about peer support groups</span>
      </Button>
    }
  >
    <p>
      Meet others on the same path, share what works and keep each other going.
    </p>
  </Card>
</CardGroup>
