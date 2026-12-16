@target:reference
Feature: Accordion
  A slice of the accordion's behaviour specification: toggling a panel by
  keyboard, single-open mode and the invariants every state must keep.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Accordion Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
  - U.S. Web Design System, Accordion:
    https://designsystem.digital.gov/components/accordion/

  Scenario: Enter toggles a panel
    Given the "Accordion" example
    When I press Enter on the "Section 1" button
    Then the "Section 1" panel is expanded
    And the "Section 1" panel is visible
    And focus is on the "Section 1" button
    When I press Enter
    Then the "Section 1" panel is collapsed
    And the "Section 1" panel is hidden
    And focus is on the "Section 1" button

  Scenario: Space toggles a panel
    Given the "Accordion" example
    When I press Space on the "Section 2" button
    Then the "Section 2" panel is expanded
    And the "Section 2" panel is visible
    And focus is on the "Section 2" button
    When I press Space
    Then the "Section 2" panel is collapsed
    And the "Section 2" panel is hidden
    And focus is on the "Section 2" button

  Scenario: Opening a panel in a single-open accordion closes the others
    Given the "Accordion" example
    When I press the "Section 1" button
    And I press the "Section 2" button
    Then the "Section 1" panel is collapsed
    And the "Section 1" panel is hidden
    And the "Section 2" panel is expanded
    And the "Section 2" panel is visible

  @invariant
  Scenario: Every panel is visible exactly when its button is expanded
    Then every panel is visible exactly when its button is expanded

  @invariant
  Scenario: A single-open accordion never has more than one panel expanded
    Given the "Accordion" example
    Then at most one panel is expanded

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
