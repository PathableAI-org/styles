import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which benefits has the participant applied for?">
  <Checkbox
    id="checkbox-disabled-snap"
    name="benefits[]"
    value="snap"
    label="Food assistance"
    defaultChecked
    disabled
  />
  <Checkbox
    id="checkbox-disabled-housing"
    name="benefits[]"
    value="housing"
    label="Housing assistance"
    disabled
  />
  <Checkbox
    id="checkbox-disabled-medicaid"
    name="benefits[]"
    value="medicaid"
    label="Health coverage"
    aria-disabled="true"
  />
  <Checkbox
    id="checkbox-disabled-employment"
    name="benefits[]"
    value="employment"
    label="Employment services"
    indeterminate
    disabled
  />
</CheckboxGroup>
