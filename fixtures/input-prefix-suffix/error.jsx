import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Hourly wage, in dollars"
    name="hourlyWage"
    type="text"
    inputMode="decimal"
    required
    prefix="$"
    state="error"
    error="Enter an hourly wage, such as 18.50."
  />
  <Button type="submit">Save</Button>
</Form>
