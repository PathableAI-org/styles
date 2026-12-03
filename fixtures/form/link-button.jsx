import { Button, ButtonGroup, Form, TextInput } from '@pathableai/react'

;<Form action="/participants" method="post">
  <TextInput
    id="form-link-button-name"
    name="name"
    label="Participant name"
    hint={
      <>
        Use the name on the participant's identification. See the{' '}
        <a href="/help/names">naming guidance</a>.
      </>
    }
  />
  <ButtonGroup>
    <Button href="/participants" variant="secondary">
      Cancel
    </Button>
    <Button type="submit">Save intake</Button>
  </ButtonGroup>
</Form>
