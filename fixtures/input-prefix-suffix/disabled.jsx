import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Hourly wage, in dollars"
    name="hourlyWage"
    type="text"
    inputMode="decimal"
    defaultValue="18.50"
    prefix="$"
    disabled
  />
  <TextInput
    label="Hours worked this week"
    name="hoursWorked"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    defaultValue="32"
    suffix="hrs."
    disabled
  />
  <Button type="submit">Save</Button>
</Form>
