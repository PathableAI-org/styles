# USWDS deviations: footer

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-004: Footer section link focus ring colour

- **Component:** footer
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Draws the focus ring of a footer link in Bright Blue Brooks.
- **PathAble changes:** Links in the primary and secondary sections take the PathAble ink colour for the ring. Width, style and offset stay as USWDS sets them.
- **Reason:** The sections are light grey surfaces where Bright Blue Brooks is under 3:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-005: Footer contact address wrapping

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a contact link to break only at spaces.
- **PathAble changes:** A contact link takes `overflow-wrap: anywhere`.
- **Reason:** A long address pushed the page sideways at 200% text (<https://github.com/PathableAI-org/styles/issues/708>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-006: Footer contact link box

- **Component:** footer
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a contact link an inline box, about 22 px tall, with the stacked links touching.
- **PathAble changes:** A contact link is `inline-block` with block padding, at least 24 px tall, with a negative block margin that cancels the padding, so links and row heights do not move. Contact links that wrap onto separate rows are spaced `1rem` apart, at every width in the default and big footers and below mobile-lg in the slim footer, whose address row USWDS already spaces from mobile-lg up.
- **Reason:** The links were under 24 px and each covered the other's 4 px focus ring.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-007: Big footer secondary link box

- **Component:** footer
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a big footer secondary link inline.
- **PathAble changes:** The link is `inline-block`.
- **Reason:** A link wrapped onto two lines drew its outline per line fragment, not as one rectangle.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-008: Footer nav gutters below mobile-lg

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Gives the nav's row a negative side margin and each primary-content item side padding at every width.
- **PathAble changes:** Below mobile-lg the row's negative side margin and the items' matching side padding are both removed. It renders unchanged except that the row no longer extends past the page.
- **Reason:** The nav has no container padding below mobile-lg, so the row poked past the page edge and the default and slim footers scrolled sideways at 375 px with 200% text.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-009: Social link focus ring in forced colours

- **Component:** footer
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Sets `forced-color-adjust: none` on a social link, so the footer's ink ring stays #00365c.
- **PathAble changes:** In forced colours a focused social link takes a `CanvasText` outline colour.
- **Reason:** Ink is under 3:1 on a black Canvas.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-114: Slim footer address row gutters from mobile-lg to desktop

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Gives the slim footer's address row a negative side margin and each column of it side padding at every width.
- **PathAble changes:** From mobile-lg up to, but not including, desktop, the row's negative side margin and its columns' matching side padding are both removed. It renders unchanged except that the row no longer extends past its column.
- **Reason:** The columns stack in that range, so the gutter does nothing visible, but the margin is rem-based and poked past the address column, so the slim footer scrolled sideways with 200% text.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-117: Footer primary link wrapping

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a primary nav link to break only at spaces.
- **PathAble changes:** A primary nav link (`a.pathable-footer__primary-link`, as in the default and slim footers) takes `overflow-wrap: anywhere`, so at any text size a word longer than its column breaks inside the column. The big footer's group headings, which share the class, are unchanged.
- **Reason:** From mobile-lg the nav items are a third of the row wide, and at 200% text a long word such as "Accessibility" did not fit and pushed the page sideways (<https://github.com/PathableAI-org/styles/issues/1278>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-119: Footer secondary link wrapping

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a big footer group link (`.usa-footer__secondary-link a`) to break only at spaces.
- **PathAble changes:** A big footer group link (`.pathable-footer__secondary-link a`) takes `overflow-wrap: anywhere`, so at any text size a word longer than its column breaks inside the column.
- **Reason:** From desktop the big footer's link groups are a quarter of an eight-column nav wide, and at 200% text words such as "assessment", "preparation" and "Accessibility" did not fit, so they ran across the gutter and were drawn over the next column's links at 1024 to 1100 px (<https://github.com/PathableAI-org/styles/issues/1303>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-footer-1: Footer group disclosure button

- **Component:** footer
- **Claim family:** name-role-state
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** On narrow screens replaces each big footer group heading with a button, hides the list with a CSS sibling rule on the button's `aria-expanded`, and collapses every group again when the screen becomes narrow.
- **PathAble changes:** The heading stays and holds the button (`pathable-footer__primary-link-button`), which takes the heading's text. The list is hidden with its `hidden` attribute, and a group keeps its state when the width changes. The chevron has no negative left margin, which would draw it over the inset focus ring. The button's focus ring takes the section's focus colour, and in forced colours its chevron is filled `ButtonText` with `forced-color-adjust: none`.
- **Reason:** The groups stay headings for a person who moves by heading, and each list keeps its name from its heading. The section is a light grey surface where Bright Blue Brooks is under 3:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
