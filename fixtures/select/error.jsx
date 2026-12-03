import { Select } from '@pathableai/react'

;<Select
  label="Training provider"
  id="select-error-training"
  name="provider"
  state="error"
  error="Choose a training provider to continue."
>
  <option value="">- Select -</option>
  <option value="community-college">Riverside Community College</option>
  <option value="trade-school">Northside Trade School</option>
  <option value="online-academy">Open Skills Online Academy</option>
</Select>
