@target:react-button @target:react-button-controlled
Feature: Button
  The toggle button's behaviour: a button with aria-pressed that turns on and
  off by pointer and by keyboard, and the invariant every state must keep.
  This specification governs the React targets only; the styles
  implementation is static and declares no target. The examples are the
  canonical toggle fixtures: toggle (not pressed at first) and toggle-pressed
  (pressed at first). A Button without the toggle has no behaviour to specify.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Button Pattern (toggle button):
    https://www.w3.org/WAI/ARIA/apg/patterns/button/
  - U.S. Web Design System, Button:
    https://designsystem.digital.gov/components/button/

  Deviations from the references, each with its reason:
  - USWDS has no toggle button. The pressed look follows the colours USWDS
    gives each variant's active state, so a pressed button reads as held down.
  - The label does not change when the state changes, as the Authoring
    Practices require of a toggle button; the consumer owns the label.

  Scenario: A press turns the toggle on
    Given the "toggle" example
    Then the "Mute notifications" button is not pressed
    When I press the "Mute notifications" button
    Then the "Mute notifications" button is pressed

  Scenario: A second press turns it off
    Given the "toggle" example
    When I press the "Mute notifications" button
    And I press the "Mute notifications" button
    Then the "Mute notifications" button is not pressed

  Scenario: A press turns a pressed toggle off
    Given the "toggle-pressed" example
    Then the "Mute notifications" button is pressed
    When I press the "Mute notifications" button
    Then the "Mute notifications" button is not pressed

  Scenario: Enter toggles and keeps focus
    Given the "toggle" example
    When I press Enter on the "Mute notifications" button
    Then the "Mute notifications" button is pressed
    And focus is on the "Mute notifications" button
    When I press Enter
    Then the "Mute notifications" button is not pressed
    And focus is on the "Mute notifications" button

  Scenario: Space toggles and keeps focus
    Given the "toggle" example
    When I press Space on the "Mute notifications" button
    Then the "Mute notifications" button is pressed
    And focus is on the "Mute notifications" button
    When I press Space
    Then the "Mute notifications" button is not pressed
    And focus is on the "Mute notifications" button

  @invariant
  Scenario: A toggle always has a state
    Then every toggle button is pressed or not pressed

  @invariant
  Scenario: Focus is never lost
    Then focus is not lost
