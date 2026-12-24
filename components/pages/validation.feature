@target:react-validation @target:react-validation-controlled
Feature: Validation
  The validation component's behaviour: a text field with a checklist of
  requirements that marks each requirement met or not met as the user
  types, in text as well as by its check mark, and keeps a status region
  that sums up the checklist for assistive technology. The example is
  default: an "Access code" field with two requirements, at least one
  uppercase letter and at least one number. Before hydration it renders
  the default fixture, the field and a plain list of the requirements;
  after hydration it reaches the client-only checking state, where every
  requirement says it is not met, and typing reaches states such as the
  client-only partly-met state.

  References, cited for behaviour and not for code:
  - U.S. Web Design System, Validation:
    https://designsystem.digital.gov/components/validation/
  - WAI-ARIA 1.2, the status role and live regions:
    https://www.w3.org/TR/wai-aria-1.2/#status
  - The WAI-ARIA Authoring Practices have no validation checklist pattern.

  Deviations from the references, each with its reason:
  - Each requirement's state is visually hidden text inside its list item
    ("status complete" or "status incomplete"), where USWDS replaces the
    item's accessible name with an aria-label. Text inside the item keeps
    the requirement's own wording in its name and needs no aria-label on a
    list item, which the fixture ARIA rules disallow for text that is
    already visible.
  - The field keeps the hint it is described by, where USWDS overwrites the
    field's aria-describedby with its status region. The status region is a
    live region already, and the consumer's hint must not be lost.
  - The requirements are a plain list before hydration and gain their state
    text only after it. Without JavaScript nothing would update the state,
    so a stated "status incomplete" would stay wrong after typing.
  - The status region is checked for the text it comes to say after typing,
    not for its text at the moment of the last keystroke. USWDS updates it
    one second after typing pauses, so that a screen reader is not
    interrupted on every keystroke; the specification allows that delay but
    does not require it.
  - The status region takes its accessible name from the checklist's
    heading through aria-labelledby, where USWDS leaves it unnamed, so that
    the specification can find it by role and name.

  Scenario: No requirement is met at first
    Given the "default" example
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"
    And the "Access code requirements" live region is empty

  Scenario: An uppercase letter meets only that requirement
    Given the "default" example
    When I type "R" into the "Access code" field
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status complete, Use at least one number status incomplete"

  Scenario: A number meets only that requirement
    Given the "default" example
    When I type "7" into the "Access code" field
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status complete"

  Scenario: A value that meets every requirement checks them all
    Given the "default" example
    When I type "River7" into the "Access code" field
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status complete, Use at least one number status complete"
    And the "Access code requirements" live region comes to say "Use at least one uppercase letter status complete. Use at least one number status complete."

  Scenario: Text that meets no requirement leaves them unmet
    Given the "default" example
    When I type "river" into the "Access code" field
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"
    And the "Access code requirements" live region comes to say "Use at least one uppercase letter status incomplete. Use at least one number status incomplete."

  Scenario: Clearing the field unchecks every requirement
    Given the "default" example
    When I type "River7" into the "Access code" field
    And I clear the "Access code" field
    Then the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"
    And the "Access code requirements" live region comes to say "Use at least one uppercase letter status incomplete. Use at least one number status incomplete."
    And the "Access code" field has the value ""

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
