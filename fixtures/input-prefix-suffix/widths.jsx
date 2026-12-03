import { Button, Form, Icon, TextInput } from '@pathableai/react'

;<Form>
  <TextInput
    label="Time spent on site, as a percentage"
    name="onSitePercentage"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="%"
    width="2xs"
  />
  <TextInput
    label="Hours in the work placement"
    name="placementHours"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="hrs."
    width="xs"
  />
  <TextInput
    label="Participant weight, in pounds"
    name="weight"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="lbs."
    width="sm"
  />
  <TextInput
    label="Monthly transportation stipend, in dollars"
    name="stipend"
    type="text"
    inputMode="decimal"
    prefix="$"
    width="md"
  />
  <TextInput
    label="Case worker phone number"
    name="caseWorkerPhone"
    type="tel"
    autoComplete="tel"
    prefix={<Icon name="phone" />}
    width="lg"
  />
  <TextInput
    label="Distance to placement, in miles"
    name="distance"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="mi."
    width="xl"
  />
  <TextInput
    label="Total hours across all placements"
    name="totalHours"
    type="text"
    inputMode="numeric"
    pattern="[0-9]*"
    suffix="hrs."
    width="2xl"
  />
  <Button type="submit">Save</Button>
</Form>
