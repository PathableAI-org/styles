import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which intake steps are complete?">
  <Checkbox
    id="checkbox-tile-states-documents"
    name="intake-steps[]"
    value="documents"
    variant="tile"
    label="Intake documents"
    description="Some of the required forms are on file."
    indeterminate
  />
  <Checkbox
    id="checkbox-tile-states-eligibility"
    name="intake-steps[]"
    value="eligibility"
    variant="tile"
    label="Eligibility review"
    description="Completed by the intake coordinator."
    defaultChecked
    aria-disabled="true"
  />
  <Checkbox
    id="checkbox-tile-states-referrals"
    name="intake-steps[]"
    value="referrals"
    variant="tile"
    label="Referrals"
    indeterminate
    aria-disabled="true"
  />
</CheckboxGroup>
