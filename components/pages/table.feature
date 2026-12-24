@target:react-table @target:react-table-controlled
Feature: Table
  The sortable columns' behaviour: a sort button in each sortable column's
  header cell that sorts the rows by that column, by pointer and by
  keyboard, and the invariants every state must keep. This specification
  governs the React targets only; the styles implementation is static and
  declares no target. The examples are the canonical sortable fixtures:
  sortable (no column sorted at first) and sortable-sorted (sorted by
  Participant, ascending, at first). In both, the Participant and Next
  meeting columns sort and the Status column does not. A Table without
  sortable columns has no behaviour to specify.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Sortable Table Example:
    https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/
  - U.S. Web Design System, Table (sortable):
    https://designsystem.digital.gov/components/table/

  Deviations from the references, each with its reason:
  - USWDS announces each new sort in a live region. The sort state is read
    from aria-sort on the header cell, as in the Authoring Practices
    example, so no announcement is made.
  - USWDS shades the cells of the sorted column. Only the header cell shows
    the sort here, with its shading and an arrow, so the body keeps the
    striped and borderless looks unchanged.
  - Before hydration the header cells are plain, with no sort button; the
    initially sorted column already has aria-sort, and the rows are in the
    order the application gave.

  Scenario: No column is sorted at first
    Given the "sortable" example
    Then the "Participant" column is not sorted
    And the "Next meeting" column is not sorted
    And the cells of the "Participant" column read "Maria Alvarez, James Okafor, Linh Tran, Samuel Reyes"

  Scenario: A press sorts a column ascending
    Given the "sortable" example
    When I press the "Participant" button
    Then the "Participant" column is sorted ascending
    And the cells of the "Participant" column read "James Okafor, Linh Tran, Maria Alvarez, Samuel Reyes"

  Scenario: A second press reverses the sort
    Given the "sortable" example
    When I press the "Participant" button
    And I press the "Participant" button
    Then the "Participant" column is sorted descending
    And the cells of the "Participant" column read "Samuel Reyes, Maria Alvarez, Linh Tran, James Okafor"

  Scenario: A third press sorts the column ascending again
    Given the "sortable" example
    When I press the "Participant" button
    And I press the "Participant" button
    And I press the "Participant" button
    Then the "Participant" column is sorted ascending
    And the cells of the "Participant" column read "James Okafor, Linh Tran, Maria Alvarez, Samuel Reyes"

  Scenario: Sorting another column moves the sort to it
    Given the "sortable" example
    When I press the "Participant" button
    And I press the "Next meeting" button
    Then the "Next meeting" column is sorted ascending
    And the "Participant" column is not sorted
    And the cells of the "Participant" column read "James Okafor, Samuel Reyes, Maria Alvarez, Linh Tran"

  Scenario: A column sorted at first reverses on a press
    Given the "sortable-sorted" example
    Then the "Participant" column is sorted ascending
    And the cells of the "Participant" column read "James Okafor, Linh Tran, Maria Alvarez, Samuel Reyes"
    When I press the "Participant" button
    Then the "Participant" column is sorted descending
    And the cells of the "Participant" column read "Samuel Reyes, Maria Alvarez, Linh Tran, James Okafor"

  Scenario: Enter sorts and keeps focus
    Given the "sortable" example
    When I press Enter on the "Participant" button
    Then the "Participant" column is sorted ascending
    And focus is on the "Participant" button
    When I press Enter
    Then the "Participant" column is sorted descending
    And focus is on the "Participant" button

  Scenario: Space sorts and keeps focus
    Given the "sortable" example
    When I press Space on the "Next meeting" button
    Then the "Next meeting" column is sorted ascending
    And focus is on the "Next meeting" button
    When I press Space
    Then the "Next meeting" column is sorted descending
    And focus is on the "Next meeting" button

  @invariant
  Scenario: At most one column is sorted
    Then at most one column of each table is sorted

  @invariant
  Scenario: Every sort state is valid
    Then every column header's sort state is ascending, descending or none

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
