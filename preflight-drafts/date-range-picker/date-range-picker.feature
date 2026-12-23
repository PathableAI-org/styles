@target:react-date-range-picker @target:react-date-range-picker-controlled
@walk-keys:ArrowRight
Feature: Date range picker
  Two date pickers, for a start date and an end date, that limit each other:
  the end calendar allows no date before the start date, and the start
  calendar no date after the end date. Each calendar behaves as the date
  picker's does (its own specification covers the keys, choosing, closing
  and focus), and at most one is open at a time. This specification covers what
  the pair adds. It governs the React targets only; the styles
  implementation is internal and static and declares no target.

  The examples are default (both fields empty) and both-dates (06/10/2026 to
  06/18/2026), both with today being 22 June 2026, which each target fixes.
  Both render their fixtures on the server and after hydration; the open
  calendars are reached from them by an action.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Date Picker Dialog example:
    https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
  - U.S. Web Design System, Date range picker:
    https://designsystem.digital.gov/components/date-range-picker/

  Deviations from the references, each with its reason:
  - Every deviation of the date picker specification applies to each
    calendar, for the same reasons. The status regions are named "Start date
    calendar status" and "End date calendar status".
  - At most one calendar is open, as in USWDS, where a calendar closes when
    focus leaves it. The open calendar keeps focus and a press outside closes
    it, so the other calendar's button cannot be reached while it is open.
  - The dates between the start and the end date are marked only by a class,
    as in USWDS, so a screen reader user hears no range. Each date's
    accessible name already says which date it is, and both fields show the
    range; whether to add a range hint is the open question D-3 in the gap
    list.

  Scenario: Both calendars start closed
    Given the "default" example
    Then the "Choose start date" dialog is closed
    And the "Choose end date" dialog is closed
    And the "Toggle start date calendar" button controls the "Choose start date" dialog
    And the "Toggle end date calendar" button controls the "Choose end date" dialog

  Scenario: A chosen start date limits the end calendar
    Given the "default" example
    When I press the "Toggle start date calendar" button
    And I press the "10 June 2026 Wednesday" button
    Then the "Program start date" field has the value "06/10/2026"
    When I press the "Toggle end date calendar" button
    Then the "Choose end date" dialog is open
    And focus is on the "10 June 2026 Wednesday" button
    And the "9 June 2026 Tuesday" button is disabled
    And the "10 June 2026 Wednesday" button is not disabled

  Scenario: A chosen end date limits the start calendar
    Given the "both-dates" example
    When I press the "Toggle start date calendar" button
    Then focus is on the "10 June 2026 Wednesday" button
    And the cell of the "10 June 2026 Wednesday" button is selected
    And the "18 June 2026 Thursday" button is not disabled
    And the "19 June 2026 Friday" button is disabled

  Scenario: A typed start date limits the end calendar
    Given the "default" example
    When I type "06/12/2026" into the "Program start date" field
    And I press the "Toggle end date calendar" button
    Then the "11 June 2026 Thursday" button is disabled
    And the "12 June 2026 Friday" button is not disabled

  Scenario: The keys cannot move the end date before the start date
    Given the "both-dates" example
    When I press the "Toggle end date calendar" button
    And I press PageUp
    Then focus is on the "10 June 2026 Wednesday" button

  Scenario: Escape closes the end calendar and returns focus to its button
    Given the "both-dates" example
    When I press the "Toggle end date calendar" button
    And I press Escape
    Then the "Choose end date" dialog is closed
    And the "Program end date" field has the value "06/18/2026"
    And focus is on the "Toggle end date calendar" button

  Scenario: Choosing an end date keeps the start date
    Given the "both-dates" example
    When I press the "Toggle end date calendar" button
    And I press ArrowRight
    And I press Enter
    Then the "Program end date" field has the value "06/19/2026"
    And the "Program start date" field has the value "06/10/2026"

  @invariant
  Scenario: Each calendar is shown exactly when its button is expanded
    Then every panel is visible exactly when its button is expanded
    And every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: At most one calendar is open
    Then at most one panel is expanded

  @invariant
  Scenario: Focus stays in an open calendar
    Then while the "Choose start date" dialog is open, focus is inside it
    And while the "Choose end date" dialog is open, focus is inside it

  @invariant
  Scenario: Every calendar grid has one tab stop and at most one selected cell
    Then every grid has one tab stop
    And every grid has at most one selected cell

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
