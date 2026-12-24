@target:react-in-page-navigation @target:react-in-page-navigation-controlled
Feature: In-page navigation
  The in-page navigation's behaviour: following a link to a section of the
  page by pointer and by keyboard, which link is marked current, moving
  between the links, and the invariants every state must keep. The examples
  are the canonical in-page navigation fixtures: default (four sections, the
  first link current) and nested (sections with subsections, whose links sit
  one level in, the first link current).

  References, cited for behaviour and not for code:
  - U.S. Web Design System, In-page navigation:
    https://designsystem.digital.gov/components/in-page-navigation/
  - WAI-ARIA 1.2, aria-current (state), the location value:
    https://www.w3.org/TR/wai-aria-1.2/#aria-current
  - WAI-ARIA Authoring Practices, Landmark Regions (navigation):
    https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/

  Deviations from the references, each with its reason:
  - The current link has aria-current="location" and no current class.
    USWDS marks it only with usa-current, which no assistive technology
    reads; the styles key on the attribute.
  - The links come from the consumer, not from a scan of the page's
    headings. USWDS builds the list in the browser from the h2 and h3
    elements of the main element and adds an anchor to each heading; here
    the list is rendered on the server with the rest of the page, so it
    reads correctly before hydration and the page needs no injected anchors.
  - The "On this page" heading is not focusable. USWDS gives it
    tabindex="0", which adds a tab stop that does nothing; the navigation
    takes its name from the heading with aria-labelledby.
  - Following a link moves focus to the section heading by pointer as well
    as by Enter. USWDS moves focus only on Enter; moving it on both keeps
    the next Tab in the section in every browser.
  - The navigation sits in no aside element. USWDS uses an aside, which
    inside the page's main element is a complementary landmark nested in
    main.
  - Scrolling is instant and has no scroll offset. USWDS scrolls smoothly to
    the heading less a configured offset; how the page scrolls is viewport
    behaviour, and the step vocabulary observes only which link is current,
    where focus is and the page's fragment.
  - The link of the last section whose heading is at or above the top of
    the viewport is current, or the first link when no heading is. USWDS
    makes the link of the last fully visible heading current, so on a short
    page the last section is current as soon as the page loads.
  - Below the tablet width the navigation is not shown, as in USWDS. That is
    layout, not DOM or ARIA state, so no scenario observes it.

  Scenario: The first link is current at first
    Given the "default" example
    Then the "Eligibility" link is current
    And the "Documents to bring" link is not current
    And the "How to apply" link is not current
    And the "How to appeal a decision" link is not current

  Scenario: Following a link makes it current and moves to its section
    Given the "default" example
    When I follow the "How to apply" link
    Then the "How to apply" link is current
    And the "Eligibility" link is not current
    And focus is on the "How to apply" heading
    And the page's fragment is "#in-page-navigation-default-apply"

  Scenario: Enter follows a link and moves focus to its section
    Given the "default" example
    When I press Enter on the "Documents to bring" link
    Then the "Documents to bring" link is current
    And the "Eligibility" link is not current
    And focus is on the "Documents to bring" heading
    And the page's fragment is "#in-page-navigation-default-documents"

  Scenario: Following a subsection link makes only that link current
    Given the "nested" example
    When I follow the "Proof of income" link
    Then the "Proof of income" link is current
    And the "Documents to bring" link is not current
    And the "Eligibility" link is not current
    And focus is on the "Proof of income" heading

  Scenario: Scrolling a section to the top makes its link current
    Given the "default" example
    When I scroll to the "How to apply" heading
    Then the "How to apply" link is current
    And the "Eligibility" link is not current

  Scenario: Tab moves through the links in document order
    Given the "default" example
    When I press Tab
    Then focus is on the "Eligibility" link
    When I press Tab
    Then focus is on the "Documents to bring" link
    When I press Shift+Tab
    Then focus is on the "Eligibility" link

  @invariant
  Scenario: At most one link is current
    Then at most one link in the "On this page" navigation is current

  @invariant
  Scenario: Every link leads to a section of the page
    Then every link in the "On this page" navigation points to an element on the page

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
