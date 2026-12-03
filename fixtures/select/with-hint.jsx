import { Select } from '@pathableai/react'

;<Select
  label="Preferred session format"
  id="select-with-hint-format"
  name="format"
  hint="You can change this later in your profile."
>
  <option value="">- Select -</option>
  <option value="in-person">In person</option>
  <option value="online">Online</option>
  <option value="hybrid">Hybrid</option>
</Select>
