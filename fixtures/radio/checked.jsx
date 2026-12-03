import { Radio, RadioGroup } from '@pathableai/react'

;<RadioGroup legend="What is the participant's employment goal?">
  <Radio
    id="radio-checked-job-search"
    name="radio-checked-goal"
    value="job-search"
    label="Job search skills"
    defaultChecked
  />
  <Radio
    id="radio-checked-training"
    name="radio-checked-goal"
    value="training"
    label="Vocational training"
  />
  <Radio
    id="radio-checked-education"
    name="radio-checked-goal"
    value="education"
    label="Return to school"
  />
</RadioGroup>
