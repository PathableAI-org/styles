import { Button, ButtonGroup } from '@pathableai/react'

;<ButtonGroup variant="segmented">
  <Button type="button" aria-pressed="true" className="width-auto">
    List
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Board
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Calendar
  </Button>
</ButtonGroup>
