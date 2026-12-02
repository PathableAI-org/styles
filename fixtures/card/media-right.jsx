import { Button, Card, CardGroup } from '@pathableai/react'

;<CardGroup aria-label="Counselling services">
  <Card
    heading="Benefits counselling"
    headingLevel={3}
    layout="flag"
    mediaSide="media-right"
    media={<img src="/assets/img/hero.jpg" alt="" />}
    footer={
      <Button href="/services/benefits-counselling">
        Learn more
        <span className="pathable-sr-only"> about benefits counselling</span>
      </Button>
    }
  >
    <p>
      Find out how earnings from work affect your benefits before you accept an
      offer.
    </p>
  </Card>
</CardGroup>
