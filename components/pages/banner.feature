@target:react-banner @target:react-banner-controlled
Feature: Banner
  The banner's behaviour: a single disclosure that shows and hides how to
  tell that the site is an official PathAble site, by pointer and by
  keyboard, at the default and the narrow width, and the invariants every
  state must keep. The examples are the canonical banner fixtures: default
  (collapsed) and expanded (the guidance shown).

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Disclosure (Show/Hide) Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
  - U.S. Web Design System, Banner:
    https://designsystem.digital.gov/components/banner/

  Deviations from the references, each with its reason:
  - The header has no expanded modifier class. USWDS adds
    usa-banner__header--expanded with its script; here the button's
    aria-expanded holds the state alone, so the expanded state adds no class
    and the styles key on the attribute, as the header's drawer does.
  - The banner can start expanded. USWDS reads its initial state from an
    attribute no markup sets, so it always starts collapsed; here the initial
    state is the expanded fixture's or the consumer's.
  - The banner is not built on the accordion. USWDS wraps it in usa-accordion
    and reuses that script; here it is one disclosure with one button, so no
    accordion rule (such as single-open) applies.
  - Escape does not collapse the guidance. Neither reference asks for it, and
    the guidance is in the page flow, not a popup.

  Scenario: A press shows and hides the guidance
    Given the "default" example
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden
    When I press the "Here’s how you know" button
    Then the "Here’s how you know" panel is expanded
    And the "Here’s how you know" panel is visible
    When I press the "Here’s how you know" button
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden

  Scenario: Enter toggles the guidance and keeps focus
    Given the "default" example
    When I press Enter on the "Here’s how you know" button
    Then the "Here’s how you know" panel is expanded
    And the "Here’s how you know" panel is visible
    And focus is on the "Here’s how you know" button
    When I press Enter
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden
    And focus is on the "Here’s how you know" button

  Scenario: Space toggles the guidance and keeps focus
    Given the "default" example
    When I press Space on the "Here’s how you know" button
    Then the "Here’s how you know" panel is expanded
    And the "Here’s how you know" panel is visible
    And focus is on the "Here’s how you know" button
    When I press Space
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden
    And focus is on the "Here’s how you know" button

  Scenario: An expanded banner collapses on a press
    Given the "expanded" example
    Then the "Here’s how you know" panel is expanded
    And the "Here’s how you know" panel is visible
    When I press the "Here’s how you know" button
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden

  Scenario: Tab reaches the button first
    Given the "default" example
    When I press Tab
    Then focus is on the "Here’s how you know" button

  Scenario: The banner toggles the same way at a narrow width
    Given the "default" example at a narrow viewport
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden
    When I press the "Here’s how you know" button
    Then the "Here’s how you know" panel is expanded
    And the "Here’s how you know" panel is visible
    When I press Enter on the "Here’s how you know" button
    Then the "Here’s how you know" panel is collapsed
    And the "Here’s how you know" panel is hidden

  @invariant
  Scenario: The button names an existing panel
    Then every button names an existing panel

  @invariant
  Scenario: The guidance is visible exactly when the button is expanded
    Then every panel is visible exactly when its button is expanded

  @invariant
  Scenario: The collapsed guidance has hidden and the expanded guidance does not
    Then every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
