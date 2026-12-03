import { Button, Form, Icon, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Participant mobile phone number"
    name="mobilePhone"
    type="tel"
    autoComplete="tel"
    prefix={<Icon name="phone" />}
  />
  <Button type="submit">Save</Button>
</Form>
