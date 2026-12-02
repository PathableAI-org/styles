import { Button, ButtonGroup } from '@pathableai/react'

;<ButtonGroup variant="segmented">
  <Button type="button" aria-pressed="true" className="width-auto">
    List view
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Board view
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Calendar view
  </Button>
</ButtonGroup>
