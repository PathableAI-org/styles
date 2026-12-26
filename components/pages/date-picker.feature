@target:react-date-picker @target:react-date-picker-controlled
@walk-keys:ArrowRight,ArrowDown
Feature: Date picker
  A text field for a date with a button that opens a calendar dialog. The
  calendar is a grid of date buttons with one tab stop; the arrow keys,
  Home, End, Page Up and Page Down move the focused date, Enter or a press on
  a date chooses it and closes the calendar, Escape or a press outside closes
  it, and focus stays in it while it is open. This specification governs the
  React targets only; the styles implementation is internal and static and
  declares no target.

  The examples are default (an empty field) and default-date (the field holds
  06/15/2026), both with today being 22 June 2026, which each target fixes.
  Both render their fixtures on the server and after hydration; the open
  calendar is reached from them by an action. A third example,
  restricted-range, holds 06/17/2026 and allows only the dates from 8 June to
  20 July 2026.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Date Picker Dialog example:
    https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
  - U.S. Web Design System, Date picker:
    https://designsystem.digital.gov/components/date-picker/

  Deviations from the references, each with its reason:
  - A typed date that is not a valid date sets aria-invalid on the field when
    the field loses focus. USWDS sets the field's custom validity message
    instead, which the browser shows only when the form is sent; aria-invalid
    is announced at once and matches the other fields of this design system.
  - The status region has the accessible name "Calendar status" (an
    aria-label), where USWDS leaves it unnamed. A name lets the specification
    find the region. It announces the month shown when the month changes.
  - The page outside the open calendar is not made inert, as in USWDS. The
    Authoring Practices example does not make it inert either; focus is kept
    inside the calendar while it is open, and a press outside closes it.
  - The calendar's date buttons have one tab stop (tabindex 0 on the focused
    date and -1 on the others), as in USWDS and the Authoring Practices. The
    canonical fixtures gain these tabindex values.
  - Today's date is marked with aria-current="date", as the Authoring
    Practices do; USWDS marks it only with a class.

  Scenario: The calendar starts closed
    Given the "default" example
    Then the "Choose date" dialog is closed
    And the "Toggle calendar" panel is collapsed
    And the "Toggle calendar" button controls the "Choose date" dialog

  Scenario: An empty field opens the calendar on today
    Given the "default" example
    When I press the "Toggle calendar" button
    Then the "Choose date" dialog is open
    And the "Toggle calendar" panel is expanded
    And focus is on the "22 June 2026 Monday" button
    And the "22 June 2026 Monday" button is current
    And the tab stop of the "June 2026" grid is the "22 June 2026 Monday" button

  Scenario: A field with a date opens the calendar on that date
    Given the "default-date" example
    When I press the "Toggle calendar" button
    Then focus is on the "15 June 2026 Monday" button
    And the cell of the "15 June 2026 Monday" button is selected
    And the cell of the "22 June 2026 Monday" button is not selected

  Scenario: The arrow keys move by a day and a week
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press ArrowRight
    Then focus is on the "16 June 2026 Tuesday" button
    When I press ArrowDown
    Then focus is on the "23 June 2026 Tuesday" button
    When I press ArrowLeft
    Then focus is on the "22 June 2026 Monday" button
    When I press ArrowUp
    Then focus is on the "15 June 2026 Monday" button
    And the tab stop of the "June 2026" grid is the "15 June 2026 Monday" button

  Scenario: Moving past the last date shows the next month
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press ArrowDown
    And I press ArrowDown
    And I press ArrowDown
    Then focus is on the "6 July 2026 Monday" button
    And focus is inside the "July 2026" grid
    And the "Calendar status" live region comes to say "July 2026"

  Scenario: Home and End move to the start and end of the week
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press Home
    Then focus is on the "14 June 2026 Sunday" button
    When I press End
    Then focus is on the "20 June 2026 Saturday" button

  Scenario: Page Up and Page Down move by a month, and with Shift by a year
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press PageDown
    Then focus is on the "15 July 2026 Wednesday" button
    When I press PageUp
    Then focus is on the "15 June 2026 Monday" button
    When I press Shift+PageDown
    Then focus is on the "15 June 2027 Tuesday" button
    When I press Shift+PageUp
    Then focus is on the "15 June 2026 Monday" button

  Scenario: Enter chooses the focused date and closes the calendar
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press ArrowRight
    And I press Enter
    Then the "Choose date" dialog is closed
    And the "Appointment date" field has the value "06/16/2026"
    And focus is on the "Toggle calendar" button

  Scenario: A press on a date chooses it
    Given the "default" example
    When I press the "Toggle calendar" button
    And I press the "18 June 2026 Thursday" button
    Then the "Appointment date" field has the value "06/18/2026"
    And the "Choose date" dialog is closed

  Scenario: Escape closes the calendar without a change
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press ArrowRight
    And I press Escape
    Then the "Choose date" dialog is closed
    And the "Appointment date" field has the value "06/15/2026"
    And focus is on the "Toggle calendar" button

  Scenario: A press outside closes the calendar
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press outside the "Choose date" dialog
    Then the "Choose date" dialog is closed
    And the "Appointment date" field has the value "06/15/2026"

  Scenario: Tab and Shift+Tab stay in the calendar
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press Tab
    Then focus is on the "Navigate back one year" button
    When I press Shift+Tab
    Then focus is on the "15 June 2026 Monday" button
    When I press Shift+Tab
    Then focus is on the "Navigate forward one year" button
    And focus is inside the "Choose date" dialog

  Scenario: The month buttons move the calendar and keep focus
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press the "Navigate forward one month" button
    Then focus is on the "Navigate forward one month" button
    And the tab stop of the "July 2026" grid is the "15 July 2026 Wednesday" button
    And the "Calendar status" live region comes to say "July 2026"

  Scenario: A typed date opens the calendar on it
    Given the "default" example
    When I type "07/04/2026" into the "Appointment date" field
    And I press the "Toggle calendar" button
    Then focus is on the "4 July 2026 Saturday" button
    And the cell of the "4 July 2026 Saturday" button is selected

  Scenario: A typed date that is not a date makes the field invalid
    Given the "default" example
    When I type "13/45/2026" into the "Appointment date" field
    And I press Tab
    Then the "Appointment date" field is invalid
    When I clear the "Appointment date" field
    And I type "06/18/2026" into the "Appointment date" field
    And I press Tab
    Then the "Appointment date" field is not invalid

  Scenario: The month list chooses a month
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press the "June. Select month" button
    Then focus is on the "June" button
    And the cell of the "June" button is selected
    And the tab stop of the "Months" grid is the "June" button
    When I press ArrowRight
    And I press Enter
    Then focus is on the "15 July 2026 Wednesday" button

  Scenario: The year list chooses a year
    Given the "default-date" example
    When I press the "Toggle calendar" button
    And I press the "2026. Select year" button
    Then focus is on the "2026" button
    And the cell of the "2026" button is selected
    When I press ArrowRight
    And I press Enter
    Then focus is on the "15 June 2027 Tuesday" button

  Scenario: Dates outside the allowed range cannot be chosen or reached
    Given the "restricted-range" example
    When I press the "Toggle calendar" button
    Then the "7 June 2026 Sunday" button is disabled
    And the "8 June 2026 Monday" button is not disabled
    When I press ArrowUp
    And I press ArrowUp
    Then focus is on the "8 June 2026 Monday" button

  @invariant
  Scenario: The calendar is shown exactly when its button is expanded
    Then every panel is visible exactly when its button is expanded
    And every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Focus stays in the open calendar
    Then while the "Choose date" dialog is open, focus is inside it

  @invariant
  Scenario: Every calendar grid has one tab stop and at most one selected cell
    Then every grid has one tab stop
    And every grid has at most one selected cell

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
