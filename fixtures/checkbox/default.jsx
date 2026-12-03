import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which supports does the participant need?">
  <Checkbox
    id="checkbox-default-transportation"
    name="supports[]"
    value="transportation"
    label="Transportation assistance"
  />
  <Checkbox
    id="checkbox-default-child-care"
    name="supports[]"
    value="child-care"
    label="Child care"
    description="Covers care during appointments and training hours."
  />
  <Checkbox
    id="checkbox-default-interview-clothing"
    name="supports[]"
    value="interview-clothing"
    label="Interview clothing"
  />
</CheckboxGroup>
