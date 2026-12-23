@target:react-modal @target:react-modal-controlled
Feature: Modal
  The modal's behaviour: opening the dialog from its opener by pointer and by
  keyboard, moving focus into it and keeping it there, making the rest of the
  page inert, closing it with Escape, its close button, a footer button or a
  press outside it, returning focus to the opener, a forced-action modal that
  only its own buttons close, and the invariants every state must keep. The
  modal is a dialog element with the pathable-modal class, opened with
  showModal, so the open dialog is in the top layer and its scrim is the
  dialog's backdrop; there is no overlay wrapper. The opener is a button
  beside the dialog that names it in aria-controls. A closed modal stays in
  the page as a dialog without the open attribute, so the dialog and its
  markup are always present. The examples start closed, because an example
  renders with nothing focused and an open modal holds focus: closed (a modal
  that can be closed, opened by "Finish assessment") and forced-action-closed
  (a forced-action modal, opened by "Withdraw consent"). The open fixtures
  default, large and forced-action are the states the scenarios reach; they
  are client-only, because only showModal opens a modal dialog.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Dialog (Modal) Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
  - U.S. Web Design System, Modal:
    https://designsystem.digital.gov/components/modal/
  - HTML Living Standard, the dialog element and showModal:
    https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element

  Deviations from the references, each with its reason:
  - The open dialog is in the top layer and the rest of the page is inert,
    through the native modal dialog. USWDS moves the modal to the end of the
    body and sets aria-hidden on every other child of the body; the native
    modal state makes the page outside the dialog unreachable by pointer,
    keyboard and assistive technology without changing the consumer's
    markup.
  - Focus moves to the first button in the dialog, which is the first footer
    button, as USWDS and the native dialog do. The Authoring Practices advise
    the least destructive action for an irreversible one; the consumer puts
    that button first.
  - The page behind an open modal is not scrolled or padded by script. USWDS
    locks the body's scroll and pads it by the scrollbar's width with inline
    styles; scrolling is viewport behaviour outside the step vocabulary, and
    the inert page already holds the reader in the dialog.
  - The opener has no aria-haspopup and no aria-expanded, as in USWDS and
    the Authoring Practices.
  - A second Escape in a forced-action modal does not close it, although a
    browser may close a native modal dialog on a repeated Escape without
    letting the page cancel it.

  Scenario: Pressing the opener opens the dialog with focus inside
    Given the "closed" example
    Then the "Submit the intake assessment?" dialog is closed
    When I press the "Finish assessment" button
    Then the "Submit the intake assessment?" dialog is open
    And the "Submit the intake assessment?" dialog is in the top layer
    And focus is on the "Submit assessment" button
    And the page outside the "Submit the intake assessment?" dialog is inert

  Scenario: Enter on the opener opens the dialog
    Given the "closed" example
    When I press Enter on the "Finish assessment" button
    Then the "Submit the intake assessment?" dialog is open
    And focus is inside the "Submit the intake assessment?" dialog

  Scenario: Escape closes the dialog and returns focus to the opener
    Given the "closed" example
    When I press Space on the "Finish assessment" button
    And I press Escape
    Then the "Submit the intake assessment?" dialog is closed
    And focus is on the "Finish assessment" button

  Scenario: The close button closes the dialog and returns focus to the opener
    Given the "closed" example
    When I press the "Finish assessment" button
    And I press the "Close this window" button
    Then the "Submit the intake assessment?" dialog is closed
    And focus is on the "Finish assessment" button

  Scenario: A footer button closes the dialog and returns focus to the opener
    Given the "closed" example
    When I press the "Finish assessment" button
    And I press Enter on the "Keep editing" button
    Then the "Submit the intake assessment?" dialog is closed
    And focus is on the "Finish assessment" button

  Scenario: A press outside the dialog closes it
    Given the "closed" example
    When I press the "Finish assessment" button
    And I press outside the "Submit the intake assessment?" dialog
    Then the "Submit the intake assessment?" dialog is closed
    And focus is on the "Finish assessment" button

  Scenario: Tab and Shift+Tab stay inside the open dialog
    Given the "closed" example
    When I press the "Finish assessment" button
    And I press Tab
    Then focus is on the "Keep editing" button
    When I press Tab
    Then focus is on the "Close this window" button
    When I press Tab
    Then focus is on the "Submit assessment" button
    When I press Shift+Tab
    Then focus is on the "Close this window" button

  Scenario: A forced-action modal ignores Escape
    Given the "forced-action-closed" example
    When I press the "Withdraw consent" button
    Then focus is on the "Keep sharing" button
    When I press Escape
    And I press Escape
    Then the "Withdraw consent to share information?" dialog is open
    And focus is inside the "Withdraw consent to share information?" dialog

  Scenario: A forced-action modal ignores a press outside it
    Given the "forced-action-closed" example
    When I press the "Withdraw consent" button
    And I press outside the "Withdraw consent to share information?" dialog
    Then the "Withdraw consent to share information?" dialog is open
    And focus is inside the "Withdraw consent to share information?" dialog

  Scenario: A forced-action modal closes from one of its buttons
    Given the "forced-action-closed" example
    When I press the "Withdraw consent" button
    And I press the "Keep sharing" button
    Then the "Withdraw consent to share information?" dialog is closed
    And focus is on the "Withdraw consent" button

  @invariant
  Scenario: The opener always names its dialog
    Given the "closed" example
    Then the "Finish assessment" button controls the "Submit the intake assessment?" dialog

  @invariant
  Scenario: Focus stays inside the open dialog
    Given the "closed" example
    Then while the "Submit the intake assessment?" dialog is open, focus is inside it

  @invariant
  Scenario: The forced-action opener always names its dialog
    Given the "forced-action-closed" example
    Then the "Withdraw consent" button controls the "Withdraw consent to share information?" dialog

  @invariant
  Scenario: Focus stays inside the open forced-action dialog
    Given the "forced-action-closed" example
    Then while the "Withdraw consent to share information?" dialog is open, focus is inside it

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
