@target:react-footer @target:react-footer-controlled
Feature: Footer
  The big footer's collapsing link groups: on a narrow screen each group
  heading holds a button that shows and hides the group's links, by pointer
  and by keyboard, and the invariants every state must keep. On a wide screen
  the groups are always expanded and have no button. This specification
  governs the React targets only; the styles implementation is static and
  declares no target. The example is the canonical big footer fixture, big,
  whose groups are Learn, Work, Support and About. The default and slim
  footers have no groups and no behaviour to specify.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Disclosure Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
  - U.S. Web Design System, Footer:
    https://designsystem.digital.gov/components/footer/

  Deviations from the references, each with its reason:
  - USWDS replaces each group heading with a button on narrow screens. Here
    the heading stays and holds the button, as the Authoring Practices'
    accordion example does, so the groups remain headings for a person who
    moves by heading, and each list keeps its name from its heading.
  - USWDS collapses every group again each time the screen becomes narrow.
    Here a group keeps its state when the width changes.
  - The groups collapse only after hydration. Before it the server markup
    shows every group expanded, so the links can be reached without
    JavaScript.

  Scenario: Groups start collapsed on a narrow screen
    Given the "big" example at a narrow viewport
    Then the "Learn" panel is collapsed
    And the "Learn" panel is hidden
    And the "About" panel is collapsed
    And the "About" panel is hidden

  Scenario: A press expands a group and leaves the others collapsed
    Given the "big" example at a narrow viewport
    When I press the "Work" button
    Then the "Work" panel is expanded
    And the "Work" panel is visible
    And the "Learn" panel is collapsed
    And the "Support" panel is collapsed

  Scenario: More than one group can be expanded
    Given the "big" example at a narrow viewport
    When I press the "Learn" button
    And I press the "Support" button
    Then the "Learn" panel is expanded
    And the "Support" panel is expanded

  Scenario: A second press collapses the group
    Given the "big" example at a narrow viewport
    When I press the "Learn" button
    And I press the "Learn" button
    Then the "Learn" panel is collapsed
    And the "Learn" panel is hidden

  Scenario: Enter toggles a group and keeps focus
    Given the "big" example at a narrow viewport
    When I press Enter on the "About" button
    Then the "About" panel is expanded
    And focus is on the "About" button
    When I press Enter
    Then the "About" panel is collapsed
    And focus is on the "About" button

  Scenario: Space toggles a group and keeps focus
    Given the "big" example at a narrow viewport
    When I press Space on the "About" button
    Then the "About" panel is expanded
    And focus is on the "About" button
    When I press Space
    Then the "About" panel is collapsed
    And focus is on the "About" button

  Scenario: Every group's button names its own list on a narrow screen
    Given the "big" example at a narrow viewport
    Then every button names an existing panel
    And every panel has hidden exactly when its button is collapsed
    And every panel is visible exactly when its button is expanded

  @invariant
  Scenario: Every group's button names an existing list
    Then every button names an existing panel

  @invariant
  Scenario: A list is hidden exactly when its group is collapsed
    Then every panel has hidden exactly when its button is collapsed
    And every panel is visible exactly when its button is expanded

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
