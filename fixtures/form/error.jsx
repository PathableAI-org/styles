import { Button, Form, TextInput } from '@pathableai/react'

;<Form action="/appointments" method="post" requiredNote>
  <TextInput
    id="form-error-participant"
    name="participant"
    label="Participant name"
    required
  />
  <TextInput
    id="form-error-date"
    name="date"
    label="Appointment date"
    state="error"
    error="Enter a date in the future."
    required
  />
  <Button type="submit">Book appointment</Button>
</Form>
