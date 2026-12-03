import { RangeSlider } from '@pathableai/react'

;<RangeSlider
  label="Hours per week you can study"
  id="range-aria-disabled-hours"
  name="hours"
  min={0}
  max={40}
  step={1}
  defaultValue={10}
  aria-disabled="true"
/>
