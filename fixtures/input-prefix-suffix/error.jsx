import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Hourly wage, in dollars"
    name="hourlyWage"
    type="text"
    inputMode="decimal"
    defaultValue="-4"
    prefix="$"
    state="error"
    error="Enter a wage of 0 or more, such as 18.50."
  />
  <Button type="submit">Save</Button>
</Form>
