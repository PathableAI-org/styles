import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Hours worked this week"
    name="hoursWorked"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    defaultValue="32"
    suffix="hrs."
    state="success"
    hint="Checked: 32 hours matches the timesheet."
  />
  <Button type="submit">Save</Button>
</Form>
