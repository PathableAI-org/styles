import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which appointment reminders should we send?">
  <Checkbox
    id="checkbox-tile-text"
    name="reminders[]"
    value="text"
    variant="tile"
    label="Text message"
    description="Sent the day before each appointment."
    defaultChecked
  />
  <Checkbox
    id="checkbox-tile-email"
    name="reminders[]"
    value="email"
    variant="tile"
    label="Email"
  />
  <Checkbox
    id="checkbox-tile-phone"
    name="reminders[]"
    value="phone"
    variant="tile"
    label="Phone call"
    disabled
  />
</CheckboxGroup>
