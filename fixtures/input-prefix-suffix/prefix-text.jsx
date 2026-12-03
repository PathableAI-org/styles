import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Hourly wage, in dollars"
    name="hourlyWage"
    type="text"
    inputMode="decimal"
    prefix="$"
  />
  <Button type="submit">Save</Button>
</Form>
