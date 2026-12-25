@target:react-combo-box @target:react-combo-box-controlled
@walk-keys:ArrowDown
Feature: Combo box
  A text field that filters a list of options and takes one of them: typing
  filters and opens the list, the arrow keys make an option active while
  focus stays in the field, Enter or a press on an option chooses it, Escape
  closes the list, and the invariants every state must keep. This
  specification governs the React targets only; the styles implementation is
  internal and static and declares no target.

  The examples are default (an empty field) and selected (the field holds
  "Healthcare"). Both render their fixtures on the server and after
  hydration; every open state is reached from them by an action.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Combobox Pattern, the editable combobox
    with list autocomplete:
    https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
  - U.S. Web Design System, Combo box:
    https://designsystem.digital.gov/components/combo-box/

  Deviations from the references, each with its reason:
  - DOM focus stays in the text field and aria-activedescendant names the
    active option, as the Authoring Practices describe. USWDS moves DOM focus
    into the list. Keeping focus in the field lets the user go on typing at
    any time, and the canonical fixtures already mark the active option with
    aria-activedescendant.
  - The status region has the accessible name "Learning pathway results"
    (an aria-label), where USWDS leaves it unnamed. A name lets the
    specification find the region and tells a screen reader user which field
    it belongs to.
  - ArrowDown on the last option keeps it active, and ArrowUp on the first
    option leaves no option active, as in USWDS. The Authoring Practices allow
    the list to wrap; it does not.
  - Alt+ArrowDown is not specified. The Authoring Practices list it as
    optional and USWDS does not support it.
  - Tab while an option is active chooses it, as USWDS does; the Authoring
    Practices leave this to the author. Leaving the field with typed text
    that is not an option's text puts back the chosen value, as USWDS does.

  Scenario: The list starts closed with no option active
    Given the "default" example
    Then the "Learning pathway" combobox is collapsed
    And the "Learning pathway" listbox is closed
    And the "Learning pathway" combobox has no active option
    And the "Learning pathway" combobox controls the "Learning pathway" listbox
    And the "Toggle the dropdown list" button controls the "Learning pathway" listbox

  Scenario: Typing filters the options and opens the list
    Given the "default" example
    When I type "Lo" into the "Learning pathway" field
    Then the "Learning pathway" combobox is expanded
    And the "Learning pathway" listbox is open
    And the options of the "Learning pathway" listbox read "Logistics"
    And the "Learning pathway" combobox has no active option
    And focus is on the "Learning pathway" field
    And the "Learning pathway results" live region comes to say "1 result available."

  Scenario: Typing text that matches no option says so
    Given the "default" example
    When I type "Zzz" into the "Learning pathway" field
    Then the options of the "Learning pathway" listbox read "No results found"
    And the "Learning pathway results" live region comes to say "No results."

  Scenario: The arrow keys make an option active while focus stays in the field
    Given the "default" example
    When I type "t" into the "Learning pathway" field
    Then the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"
    When I press ArrowDown
    Then the active option of the "Learning pathway" combobox is "Healthcare"
    And focus is on the "Learning pathway" field
    When I press ArrowDown
    Then the active option of the "Learning pathway" combobox is "IT support"
    When I press ArrowUp
    Then the active option of the "Learning pathway" combobox is "Healthcare"
    When I press ArrowUp
    Then the "Learning pathway" combobox has no active option
    And focus is on the "Learning pathway" field

  Scenario: ArrowDown on the last option keeps it active
    Given the "default" example
    When I type "Lo" into the "Learning pathway" field
    And I press ArrowDown
    And I press ArrowDown
    Then the active option of the "Learning pathway" combobox is "Logistics"

  Scenario: Enter chooses the active option and closes the list
    Given the "default" example
    When I type "Lo" into the "Learning pathway" field
    And I press ArrowDown
    And I press Enter
    Then the "Learning pathway" field has the value "Logistics"
    And the "Learning pathway" combobox is collapsed
    And the "Learning pathway" listbox is closed
    And the "Learning pathway" combobox has no active option
    And focus is on the "Learning pathway" field

  Scenario: The toggle opens the whole list and moves focus to the field
    Given the "default" example
    When I press the "Toggle the dropdown list" button
    Then the "Learning pathway" combobox is expanded
    And the "Toggle the dropdown list" panel is expanded
    And the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"
    And focus is on the "Learning pathway" field
    When I press the "Toggle the dropdown list" button
    Then the "Learning pathway" listbox is closed

  Scenario: A press on an option chooses it
    Given the "default" example
    When I press the "Toggle the dropdown list" button
    And I press the "IT support" option
    Then the "Learning pathway" field has the value "IT support"
    And the "Learning pathway" listbox is closed
    And focus is on the "Learning pathway" field

  Scenario: ArrowDown in a closed field opens the list on the chosen option
    Given the "selected" example
    When I press Tab
    And I press ArrowDown
    Then the "Learning pathway" listbox is open
    And the active option of the "Learning pathway" combobox is "Healthcare"

  Scenario: Reopening after a choice makes the chosen option active
    Given the "selected" example
    When I press the "Toggle the dropdown list" button
    Then the active option of the "Learning pathway" combobox is "Healthcare"
    And the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"

  Scenario: Escape closes the list and puts back the chosen value
    Given the "selected" example
    When I clear the "Learning pathway" field
    And I type "Lo" into the "Learning pathway" field
    And I press Escape
    Then the "Learning pathway" listbox is closed
    And the "Learning pathway" field has the value "Healthcare"
    And focus is on the "Learning pathway" field

  Scenario: Tab while an option is active chooses it
    Given the "default" example
    When I type "Lo" into the "Learning pathway" field
    And I press ArrowDown
    And I press Tab
    Then the "Learning pathway" field has the value "Logistics"
    And the "Learning pathway" listbox is closed

  Scenario: Leaving the field with text that is no option puts back the chosen value
    Given the "selected" example
    When I clear the "Learning pathway" field
    And I type "Zzz" into the "Learning pathway" field
    And I press Tab
    Then the "Learning pathway" field has the value "Healthcare"
    And the "Learning pathway" listbox is closed

  Scenario: The clear button empties the field and returns focus to it
    Given the "selected" example
    When I press the "Clear the select contents" button
    Then the "Learning pathway" field has the value ""
    And focus is on the "Learning pathway" field
    And the "Learning pathway" listbox is closed

  @invariant
  Scenario: The combobox is expanded exactly when its list is open
    Then the "Learning pathway" combobox is expanded exactly when the "Learning pathway" listbox is open

  @invariant
  Scenario: The toggle's list is shown exactly when the toggle is expanded
    Then every panel is visible exactly when its button is expanded
    And every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Only the active option is selected
    Then only the active option of the "Learning pathway" combobox is selected

  @invariant
  Scenario: The field always controls its list
    Then the "Learning pathway" combobox controls the "Learning pathway" listbox

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
