import { Radio, RadioGroup } from '@pathableai/react'

;<RadioGroup legend="Does the participant need transportation assistance?">
  <Radio
    id="radio-yes-no-yes"
    name="radio-yes-no-transportation"
    value="yes"
    label="Yes"
  />
  <Radio
    id="radio-yes-no-no"
    name="radio-yes-no-transportation"
    value="no"
    label="No"
  />
</RadioGroup>
