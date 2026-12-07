import { Select } from '@pathableai/react'

;<Select
  label="Learning pathway"
  id="select-error-pathway"
  name="pathway"
  state="error"
  error="Choose a learning pathway to continue."
>
  <option value="">- Select -</option>
  <option value="healthcare">Healthcare support</option>
  <option value="logistics">Logistics and warehousing</option>
  <option value="it-support">IT support</option>
</Select>
