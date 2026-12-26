@target:react-time-picker @target:react-time-picker-controlled
@walk-keys:ArrowDown
Feature: Time picker
  A combo box of times: a text field that filters a list of the times between
  a first and a last time at a fixed step, and takes one of them. It keeps
  every behaviour of the combo box (typing filters and opens the list, the
  arrow keys make an option active while focus stays in the field, Enter or a
  press on an option chooses it, Escape closes the list) and adds how typed
  text matches a time. This specification governs the React targets only;
  the styles implementation is internal and static and declares no target.

  The examples are default (an empty field) and selected (the field holds
  "1:00pm"). Both list the hours from 9:00am to 5:00pm, a step of 60
  minutes. Both render their fixtures on the server and after hydration;
  every open state is reached from them by an action.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Combobox Pattern, the editable combobox
    with list autocomplete:
    https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
  - U.S. Web Design System, Time picker:
    https://designsystem.digital.gov/components/time-picker/

  Deviations from the references, each with its reason:
  - Every deviation of the combo box specification applies here too, for the
    same reasons: focus stays in the field with aria-activedescendant, the
    status region is named ("Appointment time results"), the list does not
    wrap, Alt+ArrowDown is not specified, and Tab chooses the active option.
  - Typed text filters the list, as in the combo box. USWDS turns filtering
    off for the time picker: every time stays listed and the first time that
    matches the typed text becomes active. Here the time picker keeps the
    combo box's behaviour, so the two fields behave alike.
  - An option matches when its text starts with the typed text, ignoring
    case and one leading zero of the hour, or, for typed text that is an hour
    followed by "a" or "p", when it is a time in that hour before or after
    noon. USWDS matches the typed hour, minutes and "am" or "pm" by a
    pattern, which can give different times: typing "1" matches only
    1:00pm there. The rule here can be stated in one sentence, and it
    matches the hint's form ("09:00am" finds 9:00am).
  - The field's value is the time's text, such as "1:00pm", where USWDS
    submits a 24-hour value such as "13:00". The combo box's value is the
    option's text, and the time picker builds on it.
  - The time picker has its own classes, where USWDS adds its class to a
    combo box element and reuses the combo box classes. A class belongs to
    one component's stylesheet in this design system.

  Scenario: The list starts closed with no option active
    Given the "default" example
    Then the "Appointment time" combobox is collapsed
    And the "Appointment time" listbox is closed
    And the "Appointment time" combobox has no active option
    And the "Appointment time" combobox controls the "Appointment time" listbox

  Scenario: The toggle lists every time from the first to the last
    Given the "default" example
    When I press the "Toggle the dropdown list" button
    Then the options of the "Appointment time" listbox read "9:00am, 10:00am, 11:00am, 12:00pm, 1:00pm, 2:00pm, 3:00pm, 4:00pm, 5:00pm"
    And focus is on the "Appointment time" field

  Scenario: Typed text filters the times that start with it
    Given the "default" example
    When I type "1" into the "Appointment time" field
    Then the "Appointment time" listbox is open
    And the options of the "Appointment time" listbox read "10:00am, 11:00am, 12:00pm, 1:00pm"
    And the "Appointment time" combobox has no active option
    And the "Appointment time results" live region comes to say "4 results available."

  Scenario: An hour with a or p filters that hour before or after noon
    Given the "default" example
    When I type "4p" into the "Appointment time" field
    Then the options of the "Appointment time" listbox read "4:00pm"

  Scenario: Typed text that matches no time says so
    Given the "default" example
    When I type "Zzz" into the "Appointment time" field
    Then the options of the "Appointment time" listbox read "No results found"
    And the "Appointment time results" live region comes to say "No results."

  Scenario: The arrow keys make a time active and Enter chooses it
    Given the "default" example
    When I type "1" into the "Appointment time" field
    And I press ArrowDown
    Then the active option of the "Appointment time" combobox is "10:00am"
    When I press ArrowDown
    Then the active option of the "Appointment time" combobox is "11:00am"
    And focus is on the "Appointment time" field
    When I press Enter
    Then the "Appointment time" field has the value "11:00am"
    And the "Appointment time" listbox is closed

  Scenario: A press on a time chooses it
    Given the "default" example
    When I press the "Toggle the dropdown list" button
    And I press the "2:00pm" option
    Then the "Appointment time" field has the value "2:00pm"
    And the "Appointment time" listbox is closed
    And focus is on the "Appointment time" field

  Scenario: Reopening after a choice makes the chosen time active
    Given the "selected" example
    When I press the "Toggle the dropdown list" button
    Then the active option of the "Appointment time" combobox is "1:00pm"

  Scenario: Escape closes the list and puts back the chosen time
    Given the "selected" example
    When I clear the "Appointment time" field
    And I type "4p" into the "Appointment time" field
    And I press Escape
    Then the "Appointment time" listbox is closed
    And the "Appointment time" field has the value "1:00pm"

  Scenario: Leaving the field with text that is no time puts back the chosen time
    Given the "selected" example
    When I clear the "Appointment time" field
    And I type "Zzz" into the "Appointment time" field
    And I press Tab
    Then the "Appointment time" field has the value "1:00pm"

  @invariant
  Scenario: The combobox is expanded exactly when its list is open
    Then the "Appointment time" combobox is expanded exactly when the "Appointment time" listbox is open

  @invariant
  Scenario: The toggle's list is shown exactly when the toggle is expanded
    Then every panel is visible exactly when its button is expanded
    And every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Only the active option is selected
    Then only the active option of the "Appointment time" combobox is selected

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
