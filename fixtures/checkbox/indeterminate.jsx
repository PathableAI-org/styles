import { Checkbox, CheckboxGroup } from '@pathableai/react'

;<CheckboxGroup legend="Which intake documents are on file?">
  <Checkbox
    id="checkbox-indeterminate-all"
    name="intake-documents[]"
    value="all"
    label="All intake documents"
    indeterminate
  />
  <Checkbox
    id="checkbox-indeterminate-identification"
    name="intake-documents[]"
    value="identification"
    label="Photo identification"
    defaultChecked
  />
  <Checkbox
    id="checkbox-indeterminate-income"
    name="intake-documents[]"
    value="income"
    label="Proof of income"
  />
</CheckboxGroup>
