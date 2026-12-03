import { Radio, RadioGroup } from '@pathableai/react'

;<RadioGroup legend="Which service plan fits the participant?">
  <Radio
    id="radio-tile-standard"
    name="radio-tile-plan"
    value="standard"
    variant="tile"
    label="Standard plan"
    description="One check-in each month with a case worker."
    defaultChecked
  />
  <Radio
    id="radio-tile-intensive"
    name="radio-tile-plan"
    value="intensive"
    variant="tile"
    label="Intensive plan"
  />
  <Radio
    id="radio-tile-self-directed"
    name="radio-tile-plan"
    value="self-directed"
    variant="tile"
    label="Self-directed plan"
    disabled
  />
</RadioGroup>
