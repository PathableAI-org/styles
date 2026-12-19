@target:reference @target:react @target:react-controlled
Feature: Accordion
  The accordion's behaviour: toggling a section by pointer and by keyboard,
  single-open and multiple-open modes, moving between the section buttons,
  and the invariants every state must keep. The examples are the canonical
  accordion fixtures: default (single-open, the first section expanded),
  all-collapsed (single-open), multiple-open (two sections expanded) and
  bordered (single-open, the first section expanded).

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Accordion Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
  - U.S. Web Design System, Accordion:
    https://designsystem.digital.gov/components/accordion/

  Deviations from the references, each with its reason:
  - No Up Arrow, Down Arrow, Home or End key moves focus between the section
    buttons. The Authoring Practices make these keys optional and USWDS has
    none of them; Tab and Shift+Tab reach every section button.
  - A panel has no region role. The Authoring Practices make the role
    optional, and with many sections it adds landmark noise.
  - Expanding a section does not scroll its panel into view, as USWDS does.
    That is viewport behaviour, not DOM or ARIA state, so it is outside the
    step vocabulary.

  Scenario: A click toggles a section
    Given the "all-collapsed" example
    When I press the "Documents to bring" button
    Then the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible
    When I press the "Documents to bring" button
    Then the "Documents to bring" panel is collapsed
    And the "Documents to bring" panel is hidden

  Scenario: Enter toggles a section
    Given the "all-collapsed" example
    When I press Enter on the "Eligibility" button
    Then the "Eligibility" panel is expanded
    And the "Eligibility" panel is visible
    And focus is on the "Eligibility" button
    When I press Enter
    Then the "Eligibility" panel is collapsed
    And the "Eligibility" panel is hidden
    And focus is on the "Eligibility" button

  Scenario: Space toggles a section
    Given the "all-collapsed" example
    When I press Space on the "Documents to bring" button
    Then the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible
    And focus is on the "Documents to bring" button
    When I press Space
    Then the "Documents to bring" panel is collapsed
    And the "Documents to bring" panel is hidden
    And focus is on the "Documents to bring" button

  Scenario: Opening a section in a single-open accordion closes the others
    Given the "default" example
    When I press the "Documents to bring" button
    Then the "Eligibility" panel is collapsed
    And the "Eligibility" panel is hidden
    And the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible
    And the "How to appeal a decision" panel is collapsed
    And the "How to appeal a decision" panel is hidden

  Scenario: Opening a section in a multiple-open accordion leaves the others
    Given the "multiple-open" example
    When I press the "How to appeal a decision" button
    Then the "Eligibility" panel is expanded
    And the "Eligibility" panel is visible
    And the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible
    And the "How to appeal a decision" panel is expanded
    And the "How to appeal a decision" panel is visible

  Scenario: Closing a section in a multiple-open accordion leaves the others
    Given the "multiple-open" example
    When I press the "Eligibility" button
    Then the "Eligibility" panel is collapsed
    And the "Eligibility" panel is hidden
    And the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible
    And the "How to appeal a decision" panel is collapsed
    And the "How to appeal a decision" panel is hidden
    When I press the "Eligibility" button
    Then the "Eligibility" panel is expanded
    And the "Eligibility" panel is visible
    And the "Documents to bring" panel is expanded
    And the "Documents to bring" panel is visible

  Scenario: The expanded section of a single-open accordion can be collapsed
    Given the "default" example
    When I press the "Eligibility" button
    Then the "Eligibility" panel is collapsed
    And the "Eligibility" panel is hidden
    And the "Documents to bring" panel is collapsed
    And the "How to appeal a decision" panel is collapsed

  Scenario: Tab moves through the section buttons in document order
    Given the "default" example
    When I press Tab
    Then focus is on the "Eligibility" button
    When I press Tab
    Then focus is on the "Documents to bring" button
    When I press Tab
    Then focus is on the "How to appeal a decision" button
    When I press Shift+Tab
    Then focus is on the "Documents to bring" button

  @invariant
  Scenario: Every button names an existing panel
    Then every button names an existing panel

  @invariant
  Scenario: Every panel is visible exactly when its button is expanded
    Then every panel is visible exactly when its button is expanded

  @invariant
  Scenario: Every collapsed panel has hidden and no expanded panel has it
    Then every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: The default accordion never has more than one section expanded
    Given the "default" example
    Then at most one panel is expanded

  @invariant
  Scenario: The all-collapsed accordion never has more than one section expanded
    Given the "all-collapsed" example
    Then at most one panel is expanded

  @invariant
  Scenario: The bordered accordion never has more than one section expanded
    Given the "bordered" example
    Then at most one panel is expanded

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
