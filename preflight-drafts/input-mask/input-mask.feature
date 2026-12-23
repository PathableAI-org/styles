@target:react-input-mask @target:react-input-mask-controlled
Feature: Input mask
  The input mask's behaviour: a text field for a value of a fixed format
  that inserts the format's separators as the user types, drops characters
  the format does not allow at that position, stops at the format's length,
  and shows the rest of the format after what has been typed. The examples
  are default (a US phone number, ___-___-____, digits only) and
  alphanumeric (a case number, two letters and five digits, AA-#####).
  Before hydration each renders its fixture, a field whose native
  placeholder shows the format; after hydration it reaches the client-only
  masked state, where the format is drawn after the typed value, and typing
  reaches the client-only masked-partial state.

  References, cited for behaviour and not for code:
  - U.S. Web Design System, Input mask:
    https://designsystem.digital.gov/components/input-mask/
  - The WAI-ARIA Authoring Practices have no input mask pattern; the field
    is a native text input with its label and hint.

  Deviations from the references, each with its reason:
  - The value is reformatted on every input event, where USWDS reformats on
    keyup. The input event also fires for paste, drag and drop, dictation and
    autofill, which keyup misses, and it is the native event for a changed
    value.
  - The typed part of the drawn format is a span with its own class, where
    USWDS uses an i element styled by a descendant selector. A named class
    is the rule for a part only the client part renders, and i carries no
    meaning here.
  - The input carries no data-placeholder and the shell no data-mask
    attribute, which USWDS writes so that its script can read the format
    back. The React component holds the format as a prop, so the attributes
    would only repeat it.
  - Where the caret goes after a separator is inserted is not specified.
    USWDS moves it to the end of the value; caret position is not in the
    step vocabulary, and the component keeps the caret where the user left
    it when they edit in the middle of the value.
  - Letters typed at a letter position keep the case they were typed in,
    as in USWDS; the consumer validates or normalises case on submit.

  Scenario: The field starts empty with the format shown
    Given the "default" example
    Then the "Phone number" field has the value ""
    And the text "___-___-____" is visible

  Scenario: Typing digits inserts the separators
    Given the "default" example
    When I type "5550123456" into the "Phone number" field
    Then the "Phone number" field has the value "555-012-3456"

  Scenario: The rest of the format is shown after a partial value
    Given the "default" example
    When I type "555012" into the "Phone number" field
    Then the "Phone number" field has the value "555-012"
    And the text "555-012-____" is visible

  Scenario: Characters the format does not allow are dropped
    Given the "default" example
    When I type "555abc0123" into the "Phone number" field
    Then the "Phone number" field has the value "555-012-3"

  Scenario: Typed separators are kept in place, not doubled
    Given the "default" example
    When I type "555-012-3456" into the "Phone number" field
    Then the "Phone number" field has the value "555-012-3456"

  Scenario: Typing stops at the length of the format
    Given the "default" example
    When I type "555012345678" into the "Phone number" field
    Then the "Phone number" field has the value "555-012-3456"

  Scenario: Clearing the field shows the whole format again
    Given the "default" example
    When I type "555012" into the "Phone number" field
    And I clear the "Phone number" field
    Then the "Phone number" field has the value ""
    And the text "___-___-____" is visible

  Scenario: Letters and digits go where the format puts them
    Given the "alphanumeric" example
    When I type "CW20418" into the "Case number" field
    Then the "Case number" field has the value "CW-20418"

  Scenario: A digit where the format wants a letter is refused
    Given the "alphanumeric" example
    When I type "20418" into the "Case number" field
    Then the "Case number" field has the value ""
    And the text "__-_____" is visible

  @invariant
  Scenario: The phone number always fits its format
    Given the "default" example
    Then the "Phone number" field fits the mask "###-###-####"

  @invariant
  Scenario: The case number always fits its format
    Given the "alphanumeric" example
    Then the "Case number" field fits the mask "AA-#####"

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
