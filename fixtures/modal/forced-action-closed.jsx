import { Modal } from '@pathableai/react'

;<Modal
  id="modal-forced-action-closed"
  openerLabel="Withdraw consent"
  openerVariant="secondary"
  heading="Withdraw consent to share information?"
  headingLevel={2}
  description="The care team at Harbor Community Services will no longer see Jordan Rivera’s intake answers, goals or progress notes. Choose whether to withdraw consent or keep sharing."
  actions={[
    { label: 'Keep sharing' },
    { label: 'Withdraw', variant: 'unstyled' },
  ]}
  forceAction
/>
