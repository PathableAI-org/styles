@target:react-header @target:react-header-controlled
Feature: Header
  The header's behaviour: opening and closing a submenu or megamenu of the
  primary navigation by pointer and by keyboard, one submenu open at a time,
  closing it with Escape, by moving focus out of the primary navigation and
  by pressing outside it; and, at the narrow width, the menu button that
  opens the navigation as a drawer, which takes focus, keeps it and closes
  with its close button, Escape or a press outside it. The examples are the
  canonical header fixtures: basic (one closed submenu), two-submenus (two
  closed submenus), megamenu (the megamenu open) and, at the narrow width,
  basic with the drawer closed.

  References, cited for behaviour and not for code:
  - WAI-ARIA Authoring Practices, Example Disclosure Navigation Menu:
    https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
  - WAI-ARIA Authoring Practices, Dialog (Modal) Pattern, for the drawer's
    focus and Escape:
    https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
  - U.S. Web Design System, Header:
    https://designsystem.digital.gov/components/header/

  USWDS closes the drawer and any submenu when a link is followed, and this
  specification does the same.

  Deviations from the references, each with its reason:
  - The open drawer is not a dialog. It keeps focus inside it and closes
    with Escape, as the Authoring Practices' modal dialog does, but it stays
    the "Primary navigation" landmark with no dialog role or aria-modal, as
    in USWDS, so the navigation reads the same at every width.
  - With a submenu open, Escape closes it when focus is among the primary
    items (on a top-level item, a submenu button or in the submenu), and
    moves focus to the submenu's button only from inside the submenu, as in
    USWDS; elsewhere in the open drawer, Escape closes the drawer. USWDS
    closes both at once with Escape in the drawer, which leaves a keyboard
    user outside the submenu they were in.
  - The drawer, the overlay and the page take no class when the drawer
    opens, unlike USWDS, which adds classes to them. The menu button's
    aria-expanded holds the state, and the styles key on it.
  - The page behind the open drawer is out of reach by inert, not by
    aria-hidden and a data attribute on each element. That page is outside
    the header, so no step observes it; the "Focus stays inside the open
    drawer" scenario observes the part that is.
  - No arrow key, Home or End moves between the top-level items or the
    submenu links. The Authoring Practices' disclosure navigation menu makes
    them optional and USWDS has none; Tab and Shift+Tab reach every item.
  - Resizing the page from narrow to wide does not appear in a scenario.
    USWDS closes the drawer when its close button stops being shown; no step
    resizes a rendered page.
  - At the default width the menu button and the close button are not
    rendered, so no scenario at that width names them, and the walk's
    invariants observe only the submenus.

  Scenario: A press opens and closes a submenu
    Given the "basic" example
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden
    When I press the "Care team" button
    Then the "Care team" panel is expanded
    And the "Care team" panel is visible
    When I press the "Care team" button
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden

  Scenario: Enter opens a submenu and Tab moves into it
    Given the "basic" example
    When I press Enter on the "Care team" button
    Then the "Care team" panel is expanded
    And the "Care team" panel is visible
    And focus is on the "Care team" button
    When I press Tab
    Then focus is on the "Care team roster" link

  Scenario: Space toggles a submenu and keeps focus
    Given the "basic" example
    When I press Space on the "Care team" button
    Then the "Care team" panel is expanded
    And focus is on the "Care team" button
    When I press Space
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden
    And focus is on the "Care team" button

  Scenario: Opening a submenu closes the other
    Given the "two-submenus" example
    When I press the "Care team" button
    And I press the "Assessments" button
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden
    And the "Assessments" panel is expanded
    And the "Assessments" panel is visible

  Scenario: Escape in a submenu closes it and returns focus to its button
    Given the "basic" example
    When I press Enter on the "Care team" button
    And I press Tab
    And I press Escape
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden
    And focus is on the "Care team" button

  Scenario: Moving focus out of the primary navigation closes the submenu
    Given the "basic" example
    When I press Enter on the "Care team" button
    And I press Shift+Tab
    Then focus is on the "PathAble Care" link
    And the "Care team" panel is collapsed
    And the "Care team" panel is hidden

  Scenario: A press outside a submenu closes it
    Given the "basic" example
    When I press the "Care team" button
    And I press outside the "Care team" panel
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden

  Scenario: A press closes an open megamenu
    Given the "megamenu" example
    Then the "Care team" panel is expanded
    And the "Care team" panel is visible
    When I press the "Care team" button
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden

  Scenario: Following a link in a submenu closes it
    Given the "basic" example
    When I press the "Care team" button
    And I follow the "Care team roster" link
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden

  Scenario: The menu button opens the drawer and moves focus to its close button
    Given the "basic" example at a narrow viewport
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden
    When I press the "Menu" button
    Then the "Menu" panel is expanded
    And the "Menu" panel is visible
    And focus is on the "Close menu" button

  Scenario: The close button closes the drawer and returns focus to the menu button
    Given the "basic" example at a narrow viewport
    When I press the "Menu" button
    And I press the "Close menu" button
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden
    And focus is on the "Menu" button

  Scenario: Focus stays inside the open drawer
    Given the "basic" example at a narrow viewport
    When I press Enter on the "Menu" button
    And I press Shift+Tab
    Then focus is on the "Search" button
    And focus is inside the "Primary navigation" navigation
    When I press Tab
    Then focus is on the "Close menu" button

  Scenario: Escape closes an open submenu, then the drawer
    Given the "basic" example at a narrow viewport
    When I press Enter on the "Menu" button
    And I press Enter on the "Care team" button
    Then the "Care team" panel is expanded
    When I press Escape
    Then the "Care team" panel is collapsed
    And the "Menu" panel is expanded
    And focus is on the "Care team" button
    When I press Escape
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden
    And focus is on the "Menu" button

  Scenario: Escape outside the open submenu closes the drawer
    Given the "basic" example at a narrow viewport
    When I press Enter on the "Menu" button
    And I press Enter on the "Care team" button
    And I press Shift+Tab
    Then focus is on the "Close menu" button
    And the "Care team" panel is expanded
    When I press Escape
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden
    And focus is on the "Menu" button

  Scenario: Escape on another top-level item closes the open submenu
    Given the "basic" example
    When I press Enter on the "Care team" button
    And I press Escape on the "Assessments" link
    Then the "Care team" panel is collapsed
    And the "Care team" panel is hidden
    And focus is on the "Assessments" link

  Scenario: A press outside the drawer closes it
    Given the "basic" example at a narrow viewport
    When I press the "Menu" button
    And I press outside the "Menu" panel
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden
    And focus is on the "Menu" button

  Scenario: Following a link in the drawer closes it
    Given the "basic" example at a narrow viewport
    When I press the "Menu" button
    And I follow the "Help" link
    Then the "Menu" panel is collapsed
    And the "Menu" panel is hidden

  @invariant
  Scenario: Every button names an existing panel
    Then every button names an existing panel

  @invariant
  Scenario: The extended header's submenu is visible exactly when it is expanded
    Given the "extended" example
    Then the "Care team" panel is visible exactly when its button is expanded
    And the "Care team" panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: The megamenu is visible exactly when it is expanded
    Given the "megamenu" example
    Then the "Care team" panel is visible exactly when its button is expanded
    And the "Care team" panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: Each submenu of the two-submenu header is visible exactly when it is expanded
    Given the "two-submenus" example
    Then the "Care team" panel is visible exactly when its button is expanded
    And the "Care team" panel has hidden exactly when its button is collapsed
    And the "Assessments" panel is visible exactly when its button is expanded
    And the "Assessments" panel has hidden exactly when its button is collapsed

  @invariant
  Scenario: The two-submenu header never has more than one submenu open
    Given the "two-submenus" example
    Then at most one panel is expanded

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
