@target:react-tooltip
Feature: Tooltip
  The tooltip's behaviour: a short description that opens while the pointer
  is over its trigger button or the button has focus, stays open while the
  pointer moves onto it, and closes when neither holds or when the reader
  presses Escape, and the invariants every state must keep. The trigger is a
  button, which the tooltip describes with aria-describedby at all times, open
  or closed. The tooltip has no controlled variant: its open state belongs to
  the pointer and focus, and no prop sets it. The example is the canonical
  tooltip fixture default: a "Save draft" button whose tooltip, above it, is
  closed.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Tooltip Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/
  - U.S. Web Design System, Tooltip:
    https://designsystem.digital.gov/components/tooltip/
  - WCAG 2.2, Success Criterion 1.4.13 Content on Hover or Focus:
    https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus

  Deviations from the references, each with its reason:
  - The tooltip opens at once, with no hover delay. The Authoring Practices
    suggest a short delay, and USWDS has none; a delay is timing, which the
    step vocabulary does not observe, so the tooltip is open as soon as the
    pointer is over the button.
  - The tooltip stays open while its button has focus, even when the pointer
    leaves. USWDS closes it on any mouseleave; the Authoring Practices show it
    while the button has focus or the pointer.
  - A closed tooltip has the hidden attribute. USWDS keeps it in the layout
    and toggles aria-hidden with an opacity transition; the hidden attribute is
    DOM state the steps observe, and it keeps the closed tooltip out of the
    accessibility tree while aria-describedby still reads its text.
  - The tooltip opens on the side its placement modifier names, and the
    stylesheet may move it to another side where the browser supports CSS
    anchor positioning; the steps do not observe placement. USWDS measures the
    viewport and moves the tooltip with inline styles; inline styles break the
    markup contract, and placement is viewport behaviour outside the step
    vocabulary.
  - The trigger must be a button, and the tooltip never replaces its name.
    USWDS turns any element with a title into a trigger and adds tabindex to
    it; a button is focusable already, and a tooltip that named the control
    would hide its name from pointer users who never open it.
  - The tooltip text is the tooltip's own content, not a title attribute that
    script moves into it, so the server renders it.

  Scenario: Hovering over the button opens its tooltip
    Given the "default" example
    Then the "Saves your answers without submitting them" tooltip is closed
    When I hover over the "Save draft" button
    Then the "Saves your answers without submitting them" tooltip is open

  Scenario: Moving the pointer away closes the tooltip
    Given the "default" example
    When I hover over the "Save draft" button
    And I move the pointer away
    Then the "Saves your answers without submitting them" tooltip is closed

  Scenario: The pointer can move onto the tooltip without closing it
    Given the "default" example
    When I hover over the "Save draft" button
    And I hover over the "Saves your answers without submitting them" tooltip
    Then the "Saves your answers without submitting them" tooltip is open
    When I move the pointer away
    Then the "Saves your answers without submitting them" tooltip is closed

  Scenario: Focus opens the tooltip and moving focus away closes it
    Given the "default" example
    When I press Tab
    Then focus is on the "Save draft" button
    And the "Saves your answers without submitting them" tooltip is open
    When I press Shift+Tab
    Then the "Saves your answers without submitting them" tooltip is closed

  Scenario: Escape closes a focused button's tooltip and keeps focus
    Given the "default" example
    When I press Tab
    And I press Escape
    Then the "Saves your answers without submitting them" tooltip is closed
    And focus is on the "Save draft" button

  Scenario: Escape closes a tooltip opened by the pointer
    Given the "default" example
    When I hover over the "Save draft" button
    And I press Escape
    Then the "Saves your answers without submitting them" tooltip is closed

  Scenario: The tooltip stays open while its button has focus
    Given the "default" example
    When I press Tab
    And I hover over the "Save draft" button
    And I move the pointer away
    Then the "Saves your answers without submitting them" tooltip is open
    And focus is on the "Save draft" button

  Scenario: Pressing the button leaves its tooltip open
    Given the "default" example
    When I press Enter on the "Save draft" button
    Then the "Saves your answers without submitting them" tooltip is open
    And focus is on the "Save draft" button

  @invariant
  Scenario: The button is always described by its tooltip
    Given the "default" example
    Then the "Save draft" button is described by the "Saves your answers without submitting them" tooltip

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
