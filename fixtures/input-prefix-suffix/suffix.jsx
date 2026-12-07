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
  />
  <Button type="submit">Save</Button>
</Form>
