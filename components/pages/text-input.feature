@target:react-text-input @target:react-text-input-controlled
Feature: Text input
  The password show and hide toggle of the text input: a toggle button with
  aria-pressed after a password field, which shows the password while it is
  pressed and masks it while it is not, by pointer and by keyboard, and the
  invariants every state must keep. This specification governs the React
  targets only; the styles implementation is static and declares no target,
  and a text input without the password toggle has no behaviour to specify.
  The example is password: a password field with the toggle opt-in. Before
  hydration it renders the password fixture, a password field with no toggle;
  after hydration it reaches the client-only password-toggle state (masked,
  the toggle not pressed), and the toggle moves it to the client-only
  password-shown state.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Button Pattern (toggle button):
    https://www.w3.org/WAI/ARIA/apg/patterns/button/
  - U.S. Web Design System, Password reset form and its show password
    control: https://designsystem.digital.gov/templates/password-reset-page/

  Deviations from the references, each with its reason:
  - The toggle's label stays "Show password" when it is pressed, where USWDS
    swaps its text to "Hide password". The Authoring Practices require that a
    toggle button's label not change with its state, and aria-pressed already
    says whether the password is shown; a label that also changed would read
    as "Hide password, pressed".
  - The toggle is not rendered before hydration, where the USWDS markup has
    the button in the page from the start. A toggle that does nothing until
    the script runs is a broken control; without JavaScript the field is a
    plain password field.
  - The toggle controls one field. USWDS lets one button list several fields
    in aria-controls, as for a new password and its confirmation; a consumer
    gives each field its own toggle.
  - USWDS sets autocapitalize and autocorrect to off when the button is
    pressed. The field carries spellcheck="false" from the server render,
    and autocapitalize="off" while it is shown (HTML does not allow
    autocapitalize on a password input); autocorrect is not a standard
    attribute and is not set.

  Scenario: The password starts masked
    Given the "password" example
    Then the "Password" field is masked
    And the "Show password" button is not pressed
    And the "Show password" button controls the "Password" field

  Scenario: A press shows the password
    Given the "password" example
    When I press the "Show password" button
    Then the "Show password" button is pressed
    And the "Password" field is not masked

  Scenario: A second press masks it again
    Given the "password" example
    When I press the "Show password" button
    And I press the "Show password" button
    Then the "Show password" button is not pressed
    And the "Password" field is masked

  Scenario: Enter toggles and keeps focus
    Given the "password" example
    When I press Enter on the "Show password" button
    Then the "Password" field is not masked
    And focus is on the "Show password" button
    When I press Enter
    Then the "Password" field is masked
    And focus is on the "Show password" button

  Scenario: Space toggles and keeps focus
    Given the "password" example
    When I press Space on the "Show password" button
    Then the "Password" field is not masked
    And focus is on the "Show password" button
    When I press Space
    Then the "Password" field is masked
    And focus is on the "Show password" button

  Scenario: Showing and masking the password keep what was typed
    Given the "password" example
    When I type "Harbour-light-42" into the "Password" field
    And I press the "Show password" button
    Then the "Password" field has the value "Harbour-light-42"
    And the "Password" field is not masked
    When I press the "Show password" button
    Then the "Password" field has the value "Harbour-light-42"
    And the "Password" field is masked

  Scenario: Tab reaches the field, then the toggle
    Given the "password" example
    When I press Tab
    Then focus is on the "Password" field
    When I press Tab
    Then focus is on the "Show password" button
    When I press Shift+Tab
    Then focus is on the "Password" field

  @invariant
  Scenario: The toggle always has a state
    Then every toggle button is pressed or not pressed

  @invariant
  Scenario: The toggle always controls the password field
    Then the "Show password" button controls the "Password" field

  @invariant
  Scenario: The password is masked exactly when the toggle is not pressed
    Then the "Password" field is masked exactly when the "Show password" button is not pressed

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
