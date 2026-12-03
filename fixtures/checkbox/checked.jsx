import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which supports were arranged?">
  <Checkbox
    id="checkbox-checked-transportation"
    name="arranged-supports[]"
    value="transportation"
    label="Transportation assistance"
    defaultChecked
  />
  <Checkbox
    id="checkbox-checked-child-care"
    name="arranged-supports[]"
    value="child-care"
    label="Child care"
    defaultChecked
  />
  <Checkbox
    id="checkbox-checked-interview-clothing"
    name="arranged-supports[]"
    value="interview-clothing"
    label="Interview clothing"
  />
</CheckboxGroup>
