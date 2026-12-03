import { RangeSlider } from '@pathableai/react'

;<RangeSlider
  label="Hours per week you can study"
  id="range-disabled-hours"
  name="hours"
  min={0}
  max={40}
  step={1}
  defaultValue={10}
  disabled
/>
