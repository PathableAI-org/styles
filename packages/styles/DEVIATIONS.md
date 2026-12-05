# USWDS deviations

A USWDS deviation is, in the words of [`GLOSSARY.md`](../../GLOSSARY.md), "A
local departure from USWDS, allowed only for an approved PathAble brand choice
that USWDS settings cannot express or for a demonstrated accessibility defect."

This register is for the repository only. It is not listed in `package.json`
`files` and does not ship. Each deviation has one entry here, and its SCSS
override cites the entry's id in a comment of the form
`USWDS deviation DEV-001`. `node scripts/check-deviations.mjs`, which the
styles build runs, fails when either side lacks the other. Each entry records
the installed USWDS version, so a USWDS version bump must review every entry.

## DEV-001: Checkbox tile focus ring colour

- **Component:** checkbox
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-checkbox.scss
- **USWDS does:** The focus ring of a checked or indeterminate tile is the default USWDS focus colour, Bright Blue Brooks.
- **PathAble changes:** On a focused checked or indeterminate tile that is not disabled, the ring takes the PathAble ink colour. Width, style and offset stay as USWDS sets them.
- **Reason:** The tile is tinted rgba(1, 90, 118, 0.1), and Bright Blue Brooks on that tint is 2.55:1, under the 3:1 a focus indicator needs. Ink is 10.6:1 on the tint.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-checkbox/src/styles/_usa-checkbox.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-002: Checkbox disabled mark in forced colours

- **Component:** checkbox
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-checkbox.scss
- **USWDS does:** In forced colours, USWDS fills a disabled or `aria-disabled` checked or indeterminate box GrayText and draws the dark `-alt` mark images, so the mark is 1.28:1 or 1.50:1 against the fill in a light palette, and the checked and indeterminate states look alike.
- **PathAble changes:** In forced colours, such a box keeps the disabled fill USWDS uses outside forced colours (#757575) and the white mark images, with `forced-color-adjust: none`, so the mark is about 4.6:1 on the fill and the fill is at least 3:1 against a white or a black Canvas. The box-shadow is removed and the outline is `GrayText`, so the box has the same 2 px ring and outer size as the unchecked boxes beside it. A focused one takes a `CanvasText` ring.
- **Reason:** <https://github.com/PathableAI-org/styles/issues/661>
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-checkbox/src/styles/_usa-checkbox.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-003: External link icon in forced colours

- **Component:** link
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws the external link launch icon as a CSS mask over a `currentColor` background, which forced colours replace with Canvas, so the icon is not drawn.
- **PathAble changes:** In forced colours the icon's pseudo-element takes `forced-color-adjust: none` and a `LinkText` background, so the icon is drawn in the link's forced text colour.
- **Reason:** <https://github.com/PathableAI-org/styles/issues/665>
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/external-link.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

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

## DEV-010: Sticky-header table in the scrollable container

- **Component:** table
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-table.scss
- **USWDS does:** Sets `overflow-y: hidden` on the scrollable container and offers no way to combine it with the sticky header. A sticky-header table outside a container cannot reflow, so the page scrolls sideways at 320 px (reflow) and at 375 px with 200% text (text-resize).
- **PathAble changes:** A scrollable container holding a sticky-header table is at most 75vh tall with `overflow-y: auto`, so it scrolls both ways and the header sticks to the top of the container.
- **Reason:** <https://github.com/PathableAI-org/styles/issues/816> (bare tables scroll the page sideways), and `position: sticky` binds to the nearest scroll container, so without a height the header would never stick.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/table.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-011: Scrollable table container focus ring

- **Component:** table
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-table.scss
- **USWDS does:** The container takes the global focus outline, 0.25rem wide at no offset, on any `:focus`.
- **PathAble changes:** On `:focus-visible` only, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The ring is drawn outside the container on the surface behind it, so it takes that surface's ring colour; drawn inside, it would lie over the light table cells. `:focus-visible` keeps focus on a control inside from outlining the whole container.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-012: Scrollable table container cells wrap

- **Component:** table
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-table.scss
- **USWDS does:** Sets `white-space: nowrap` on every `td` in the scrollable container, so even a table that would fit the column when wrapped is held to one line and scrolls.
- **PathAble changes:** Cells in the container wrap, so the table is at least as wide as its longest words, and the container scrolls only when the wrapped table is still wider than it.
- **Reason:** Wide-table fixtures are shown in the container so the page does not scroll sideways (<https://github.com/PathableAI-org/styles/issues/816>), and held to one line, tables that fit 375 px when wrapped hid their last column behind container scrolling.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/table.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-013: Prose text colour

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** Sets no colour on prose, so its text takes the inherited body colour.
- **PathAble changes:** Prose sets the theme text colour, PathAble Blue (#00365c), through `--pathable-surface-text` and `--pathable-color-text`, so it follows a containing surface.
- **Reason:** PathAble Blue is the approved brand colour, and containers set the hook so prose takes their text colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-prose/src/styles/_usa-prose.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-014: Prose paragraph in a dark background

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** `.usa-dark-background p` colours paragraphs white, so a prose paragraph in a light container inside a dark background is white on white.
- **PathAble changes:** A direct-child prose paragraph inherits the prose colour.
- **Reason:** A demonstrated text-contrast defect: white text on a white surface.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-dark-background/src/styles/_usa-dark-background.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-015: Prose heading weight

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** Sets prose headings h1 to h5 bold through the `h1` to `h5` heading mixins, which `usa-prose` includes.
- **PathAble changes:** Prose headings h1 to h5 have weight 400.
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the prose heading weight alone. It changes what text-contrast measures: headings under 24px are normal-weight text and need 4.5:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/typography/headings.scss`, included by `packages/usa-prose/src/styles/_usa-prose.scss`, in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
