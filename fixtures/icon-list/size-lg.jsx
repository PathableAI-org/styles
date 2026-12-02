import { IconList } from '@pathableai/react'

;<IconList
  aria-label="Questions for your first meeting"
  size="size-lg"
  items={[
    {
      icon: 'help',
      content: (
        <>
          <strong>Goals.</strong> What kind of work do you want to do?
        </>
      ),
    },
    {
      icon: 'schedule',
      content: (
        <>
          <strong>Availability.</strong> Which days and hours can you work?
        </>
      ),
    },
    {
      icon: 'warning',
      content: (
        <>
          <strong>Barriers.</strong> What could get in the way of attending a
          job?
        </>
      ),
    },
  ]}
/>
