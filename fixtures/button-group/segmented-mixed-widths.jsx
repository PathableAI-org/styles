import { Button, ButtonGroup } from '@pathableai/react'

;<ButtonGroup variant="segmented">
  <Button type="button" aria-pressed="true">
    All tasks
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Due today
  </Button>
  <Button
    type="button"
    variant="outline"
    aria-pressed="false"
    className="width-auto"
  >
    Overdue
  </Button>
</ButtonGroup>
