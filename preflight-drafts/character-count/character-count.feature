@target:react-character-count @target:react-character-count-controlled
Feature: Character count
  The character count's behaviour: a text field with a character limit that
  shows how many characters are left as the user types, lets the user go
  over the limit and marks the field invalid while the value is too long,
  and keeps a status region for assistive technology. The example is
  default: a single-line field, "Preferred name", limited to 20 characters.
  Before hydration it renders the default fixture, a field with a native
  maxlength and a visible "You can enter up to 20 characters" message;
  after hydration it reaches the client-only counting state, and typing
  past the limit reaches the client-only over-limit state.

  References, cited for behaviour and not for code:
  - U.S. Web Design System, Character count:
    https://designsystem.digital.gov/components/character-count/
  - WAI-ARIA 1.2, the status role and live regions:
    https://www.w3.org/TR/wai-aria-1.2/#status
  - The WAI-ARIA Authoring Practices have no character count pattern.

  Deviations from the references, each with its reason:
  - The status region has the status role from the first client render,
    where USWDS inserts a bare element and adds aria-live 100 milliseconds
    later so that iOS VoiceOver does not read it on load. What a screen
    reader announces is outside this specification, and a role is
    observable DOM state where a delayed attribute is timing.
  - The status region takes its accessible name from the field's label
    through aria-labelledby, where USWDS leaves it unnamed. A name tells
    the count of one field from another's on a page with several, and lets
    the specification find the region by role and name.
  - The field is marked invalid with aria-invalid="true", where USWDS sets
    a custom validity message (setCustomValidity) after a delay. The
    attribute is DOM state with no timing, and it does not block the form's
    native submission, which stays the consumer's decision.
  - The status region's text is checked within two seconds of the last
    keystroke rather than at an exact moment. USWDS updates it 1.2 seconds
    after typing pauses, so that a screen reader is not interrupted on every
    keystroke; the specification allows that delay but does not require it.

  Scenario: The count starts at the limit
    Given the "default" example
    Then the text "20 characters allowed" is visible
    And the "Preferred name" live region says "20 characters allowed"
    And the "Preferred name" live region is polite
    And the "Preferred name" field is not invalid

  Scenario: Typing counts down the characters left
    Given the "default" example
    When I type "Amara" into the "Preferred name" field
    Then the text "15 characters left" is visible
    And the "Preferred name" live region says "15 characters left" within 2 seconds
    And the "Preferred name" field is not invalid

  Scenario: Typing past the limit keeps the text and marks the field invalid
    Given the "default" example
    When I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field
    Then the "Preferred name" field has the value "Amara Okafor-Nwosu Jr"
    And the text "1 character over limit" is visible
    And the "Preferred name" field is invalid
    And the "Preferred name" live region says "Character limit exceeded. 1 character over limit" within 2 seconds
    And the "Preferred name" live region is assertive

  Scenario: Coming back under the limit clears the error
    Given the "default" example
    When I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field
    And I clear the "Preferred name" field
    And I type "Amara" into the "Preferred name" field
    Then the text "15 characters left" is visible
    And the "Preferred name" field is not invalid
    And the "Preferred name" live region says "15 characters left" within 2 seconds
    And the "Preferred name" live region is polite

  Scenario: Clearing the field shows the limit again
    Given the "default" example
    When I type "Amara" into the "Preferred name" field
    And I clear the "Preferred name" field
    Then the text "20 characters allowed" is visible
    And the "Preferred name" live region says "20 characters allowed" within 2 seconds

  Scenario: Exactly at the limit the field is still valid
    Given the "default" example
    When I type "Amara Okafor-Nwosu J" into the "Preferred name" field
    Then the text "0 characters left" is visible
    And the "Preferred name" field is not invalid

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
