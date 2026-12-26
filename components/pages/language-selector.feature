@target:react-language-selector @target:react-language-selector-controlled
Feature: Language selector
  The language selector's behaviour for three or more languages: a
  Languages button that shows and hides a list of links to the site in
  other languages, by pointer and by keyboard; closing the list with Escape,
  by moving focus out of the selector and by pressing outside it; and the
  invariants every state must keep. The examples are the canonical language
  selector fixtures: default (closed) and open (the list shown). The
  two-languages fixture is a single link with no behaviour, so no scenario
  names it.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Disclosure (Show/Hide) Pattern:
    https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
  - WAI-ARIA Authoring Practices, Example Disclosure Navigation Menu:
    https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
  - U.S. Web Design System, Language selector:
    https://designsystem.digital.gov/components/language-selector/

  Deviations from the references, each with its reason:
  - Focus is not trapped in the open list. USWDS creates a focus trap on the
    list but never turns it on, and the disclosure pattern has none; Tab
    leaves the list, which closes it.
  - No arrow key, Home or End moves between the language links. The
    Authoring Practices' disclosure navigation menu makes them optional and
    USWDS has none; Tab and Shift+Tab reach every link.
  - The two-language selector is a link, not a button. USWDS draws a button
    with no behaviour; changing the language is navigation, so a link with
    hreflang reaches the other language without JavaScript.
  - Only the language's own name carries its lang attribute. USWDS sets lang
    on a span that also holds the English name, so the English name would be
    read in the other language.
  - Following a language link is not specified. USWDS closes the list when a
    link is pressed; the link leaves the page, so no later state remains to
    observe.

  Scenario: A press opens and closes the list
    Given the "default" example
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden
    When I press the "Languages" button
    Then the "Languages" panel is expanded
    And the "Languages" panel is visible
    When I press the "Languages" button
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden

  Scenario: Enter opens the list and Tab moves into it
    Given the "default" example
    When I press Enter on the "Languages" button
    Then the "Languages" panel is expanded
    And the "Languages" panel is visible
    And focus is on the "Languages" button
    When I press Tab
    Then focus is on the "Español Spanish" link
    When I press Tab
    Then focus is on the "Tiếng Việt Vietnamese" link

  Scenario: Space toggles the list and keeps focus
    Given the "default" example
    When I press Space on the "Languages" button
    Then the "Languages" panel is expanded
    And focus is on the "Languages" button
    When I press Space
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden
    And focus is on the "Languages" button

  Scenario: Escape in the list closes it and returns focus to the button
    Given the "default" example
    When I press Enter on the "Languages" button
    And I press Tab
    And I press Escape
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden
    And focus is on the "Languages" button

  Scenario: Escape on the button closes the list
    Given the "open" example
    When I press Escape on the "Languages" button
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden
    And focus is on the "Languages" button

  Scenario: Moving focus past the last language closes the list
    Given the "default" example
    When I press Enter on the "Languages" button
    And I press Tab
    And I press Tab
    And I press Tab
    Then focus is on the "中文 Chinese" link
    When I press Tab
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden

  Scenario: Moving focus back before the button closes the list
    Given the "open" example
    When I press Shift+Tab on the "Languages" button
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden

  Scenario: A press outside the selector closes the list
    Given the "open" example
    When I press outside the "Languages" panel
    Then the "Languages" panel is collapsed
    And the "Languages" panel is hidden

  @invariant
  Scenario: The button names an existing list
    Then every button names an existing panel

  @invariant
  Scenario: The list is visible exactly when the button is expanded
    Then every panel is visible exactly when its button is expanded

  @invariant
  Scenario: The closed list has hidden and the open list does not
    Then every panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
