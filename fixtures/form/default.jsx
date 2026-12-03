import { Button, Form, Radio, RadioGroup, TextInput } from '@pathableai/react'

;<Form action="/participants" method="post" requiredNote>
  <TextInput
    id="form-default-name"
    name="name"
    label="Participant name"
    hint="Use the name on the participant's identification."
    required
  />
  <TextInput
    id="form-default-nickname"
    name="nickname"
    label="Preferred name (optional)"
  />
  <RadioGroup legend="Preferred contact method">
    <Radio
      id="form-default-contact-email"
      name="contact"
      value="email"
      label="Email"
    />
    <Radio
      id="form-default-contact-phone"
      name="contact"
      value="phone"
      label="Phone"
    />
  </RadioGroup>
  <Button type="submit">Save intake</Button>
</Form>
