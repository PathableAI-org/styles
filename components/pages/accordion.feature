Feature: Accordion
  Placeholder behaviour specification; its format is defined later.

  Scenario: A button toggles its panel
    Given an accordion section with a closed panel
    When the user activates its button
    Then the panel is shown
