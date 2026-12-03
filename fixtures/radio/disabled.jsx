import { Radio, RadioGroup } from '@pathableai/react'

;<RadioGroup legend="Where will the next appointment take place?">
  <Radio
    id="radio-disabled-office"
    name="radio-disabled-location"
    value="office"
    label="Downtown office"
    defaultChecked
    disabled
  />
  <Radio
    id="radio-disabled-home"
    name="radio-disabled-location"
    value="home"
    label="Home visit"
    disabled
  />
  <Radio
    id="radio-disabled-video"
    name="radio-disabled-location"
    value="video"
    label="Video call"
    aria-disabled="true"
  />
</RadioGroup>
