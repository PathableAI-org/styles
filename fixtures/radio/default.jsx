import { Radio, RadioGroup } from '@pathableai/react'

;<RadioGroup legend="How should the case worker contact the participant?">
  <Radio
    id="radio-default-phone"
    name="radio-default-contact"
    value="phone"
    label="Phone call"
  />
  <Radio
    id="radio-default-text"
    name="radio-default-contact"
    value="text"
    label="Text message"
    description="Messages are sent between 9 AM and 6 PM."
  />
  <Radio
    id="radio-default-email"
    name="radio-default-contact"
    value="email"
    label="Email"
  />
</RadioGroup>
