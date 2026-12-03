import { Button, Form, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Participant weight, in pounds"
    name="weightSmall"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="lbs."
    width="small"
  />
  <TextInput
    label="Monthly transportation stipend, in dollars"
    name="stipendMedium"
    type="text"
    inputMode="decimal"
    prefix="$"
    width="medium"
  />
  <Button type="submit">Save</Button>
</Form>
