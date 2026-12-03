import { RangeSlider } from '@pathableai/react'

;<RangeSlider
  label="Hours per week you can study"
  id="range-with-hint-hours"
  name="hours"
  min={0}
  max={40}
  step={1}
  defaultValue={10}
  hint="Choose between 0 and 40 hours. You can change this later."
/>
