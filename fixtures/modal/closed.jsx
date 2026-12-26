import { Modal } from '@pathableai/react'

;<Modal
  id="modal-closed"
  openerLabel="Finish assessment"
  heading="Submit the intake assessment?"
  headingLevel={2}
  description="After you submit, the care team reviews the assessment and you can no longer edit your answers."
  actions={[
    { label: 'Submit assessment' },
    { label: 'Keep editing', variant: 'unstyled' },
  ]}
/>
