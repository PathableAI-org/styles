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

## DEV-015: Prose heading weight

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** Sets prose headings h1 to h5 bold through the `h1` to `h5` heading mixins, which `usa-prose` includes.
- **PathAble changes:** Prose headings h1 to h5 have weight 400.
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the prose heading weight alone. It changes what text-contrast measures: headings under 24px are normal-weight text and need 4.5:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/typography/headings.scss`, included by `packages/usa-prose/src/styles/_usa-prose.scss`, in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-016: Button group row gap and item margins

- **Component:** button-group
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Gives each item 0.25rem of margin on every side and no row gap, so stacked buttons are 0.5rem apart at most and their focus rings can touch.
- **PathAble changes:** The group has a row gap of 0.5rem, and its items have no top or bottom margin, so the gap is the whole vertical space between stacked buttons and wrapped rows.
- **Reason:** The focus ring of a focused button has to be visible on all four sides, which needs 8px between stacked buttons.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-017: Button group row wraps from mobile-lg

- **Component:** button-group
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Sets the group not to wrap from mobile-lg, so a row of buttons that does not fit runs past its container.
- **PathAble changes:** From mobile-lg the group wraps, so the last button moves to a new line.
- **Reason:** Long labels, more than three buttons or enlarged text would otherwise make the page scroll sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-018: Segmented button group widths

- **Component:** button-group
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Spreads the items with `space-between` below mobile-lg, shrinks them in step from `width: 100%`, and sets button widths with rules that beat a width class such as `width-auto`.
- **PathAble changes:** Items start at the left edge (`flex-start`). Below mobile-lg items grow from zero, an item whose button has a width class takes the width of that button, and each width class is repeated for a segmented button so it wins at every viewport width.
- **Reason:** A strip of narrowed buttons has to stay joined, and labels that do not fit have to wrap inside the group, so the page does not scroll sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-019: Segmented button group joint overlap below mobile-lg

- **Component:** button-group
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Makes each segmented button 2px wider than its item below mobile-lg and pulls it back with negative margins, so the first and last joints overlap by 3px or 4px.
- **PathAble changes:** Every button but the first is pulled 1px left, and the first and last are 1px wider than their item, so every joint overlaps by the 2px border width.
- **Reason:** Two borders drawn over each other made a divider wider than the outer border, so the button boundary was uneven.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-020: Segmented button group separators in forced colours

- **Component:** button-group
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Draws a separator on each button but the last, in every colour mode.
- **PathAble changes:** In forced colours the separators are not drawn.
- **Reason:** The buttons' own borders are drawn and overlap, so they already form the divider, and the separator made some dividers double.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-021: Segmented button group column at enlarged text

- **Component:** button-group
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Keeps a segmented group in one row that never wraps, and each button is no narrower than its longest word, so at enlarged text on a narrow screen the strip is wider than the viewport.
- **PathAble changes:** Below a viewport width of 20em (320px at the default text size: a screen narrower than 320px, or a narrow screen with enlarged text) the strip is one joined column: each button fills the group whatever its width class, neighbours overlap by the 2px border width with no gap, only the top corners of the first button and the bottom corners of the last are rounded, and the vertical separators are not drawn.
- **Reason:** At 200% text on a 375px screen the strip was 516px to 532px wide and the page scrolled sideways (<https://github.com/PathableAI-org/styles/issues/1088>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-022: Segmented button group current segment in forced colours

- **Component:** button-group
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Leaves the filled segment to the forced colour palette, which paints it like the outline segments.
- **PathAble changes:** In forced colours the current segment, a `pathable-button` without `pathable-button--outline`, takes the system colours SelectedItem and SelectedItemText with an inset CanvasText boundary, opts out of forced colour adjustment (`forced-color-adjust: none`), and is not matched when disabled. The focus ring of a segmented button, on `:focus-visible` and `:focus-within`, is CanvasText instead of Highlight.
- **Reason:** The current view was shown by fill alone, which forced colours remove, so it looked like the other views (<https://github.com/PathableAI-org/styles/issues/648>). With forced colour adjustment on, Chromium draws its canvas text backplate inside a SelectedItem fill and the label shows as a solid rectangle, so the segment sets every colour it paints itself. Highlight is the same colour as SelectedItem, so the ring of a button beside the current one was lost against it.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-023: Process list marker box sizing

- **Component:** process-list
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Sizes the marker as a 2.5rem content box, so its 0.25rem border adds to the size.
- **PathAble changes:** The marker is `box-sizing: border-box`, so the border sits inside the 2.5rem.
- **Reason:** The connector line is offset for a 2.5rem marker and must run through its centre; the numbered-marker guarantee sets the ring at 2.5rem overall.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-024: Process list wraps long words

- **Component:** process-list
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Leaves a step and its heading to break only at spaces.
- **PathAble changes:** A step takes `overflow-wrap: anywhere`, which its heading and description inherit, so a word breaks only when it does not fit its line.
- **Reason:** A long heading word such as application or appointment pushed the page sideways at 200% text on a 375px screen (<https://github.com/PathableAI-org/styles/issues/814>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-025: Process list marker in forced colours

- **Component:** process-list
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Leaves the marker to the forced colour palette. Its marker is a 2.5rem content box, 3rem across with its border, which has room for the backplate the browser paints behind the numeral, but the 2.5rem border-box marker of DEV-023 does not: the backplate overruns it and cuts into the top of its ring.
- **PathAble changes:** In forced colours the marker takes Canvas, CanvasText and no shadow, and opts out of forced colour adjustment (`forced-color-adjust: none`).
- **Reason:** The ring and numeral must stay a complete, visible ring in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-026: Process list heading typeface

- **Component:** process-list
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Sets the step heading in the USWDS heading font at its default weight.
- **PathAble changes:** The heading takes the PathAble heading typeface, Fredoka, at normal weight (400).
- **Reason:** The approved brand heading typeface ships only Regular, and USWDS settings cannot set this heading's family and weight alone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-027: Breadcrumb focus ring colour

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Leaves the focus ring colour to the surface behind the trail.
- **PathAble changes:** The breadcrumb resets `--pathable-surface-focus-ring` to its initial value, so its links take the default ring colour.
- **Reason:** The outline is drawn on the breadcrumb's own white background, where a light surface ring would be 1.0:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-028: Breadcrumb truncate modifier wraps

- **Component:** breadcrumb
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** With `usa-breadcrumb--truncate`, keeps the trail on one line from 480px and cuts off what does not fit with an ellipsis (`white-space: nowrap`, `overflow: hidden`, `text-overflow: ellipsis`, inline items).
- **PathAble changes:** `pathable-breadcrumb--truncate` does not take those rules, so the trail wraps like the default trail. The class is kept, and its one rule, `overflow: visible` on the list, is the list's own value.
- **Reason:** The cut-off trail loses text at 200% text and under text spacing (WCAG 1.4.4 and 1.4.12). A trail that scrolled sideways instead could not be scrolled with a keyboard alone, because Chromium does not scroll a partly visible focused link into view and does not make a list of links a Tab stop (<https://github.com/PathableAI-org/styles/issues/1086>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-029: Breadcrumb link underline

- **Component:** breadcrumb
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Underlines the span inside each link, not the link.
- **PathAble changes:** From 480px the link carries the underline and its span has none, so the text looks the same.
- **Reason:** It renders the same as USWDS. When the trail wraps, axe's link-in-text-block rule takes the links for links in running text and does not see an underline on the inner span, so the required contrast checks cannot decide the links without it. A person accepted this reason for #1086.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-030: Breadcrumb parent item is a block

- **Component:** breadcrumb
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Leaves the parent item inline below 480px, around an inline-block link.
- **PathAble changes:** The parent item is `display: block` below 480px.
- **Reason:** It renders the same as USWDS. The link is taller than the item's line, so the item overlaps it and the required contrast checks cannot decide the link's contrast without it. A person accepted this reason for #1086.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-031: Breadcrumb focused item returns to the line

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Moves the other items off screen below 480px and leaves one with focus there.
- **PathAble changes:** An item that contains the focused link takes `position: static` below 480px.
- **Reason:** The focused link, and its focus indicator, must be visible.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-032: Breadcrumb focused item paints above the next line

- **Component:** breadcrumb
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Paints each item in order, so the items on the next line of a wrapped trail paint over the focus outline of a link above them.
- **PathAble changes:** From 480px the item holding the focused link is `position: relative` with `z-index: 1`, and `left: auto` clears the off-screen offset USWDS gives every item.
- **Reason:** In forced colours the text backplate of the next line covered the bottom of the focus outline (<https://github.com/PathableAI-org/styles/issues/1086>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-033: Breadcrumb link focus outline

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Draws the link's focus outline from its element styles, which this package does not load.
- **PathAble changes:** The link draws the standard focus outline itself, in the breadcrumb's ring colour.
- **Reason:** Without it the links have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-034: Breadcrumb separators and back arrow in forced colours

- **Component:** breadcrumb
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Draws the separators and the back arrow as masks over a background colour, which forced colours replace with Canvas.
- **PathAble changes:** In forced colours the separators take CanvasText and the back arrow takes LinkText, with `forced-color-adjust: none`.
- **Reason:** The separators and the back arrow must stay visible in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-035: Alert focus ring colours

- **Component:** alert
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the focus ring of a link inside an alert in the default focus colour, Bright Blue Brooks.
- **PathAble changes:** The alert sets the ring colour for what it holds: PathAble Blue (#00365c) on the info alert, the on-accent dark blue (#001a33) on the success, warning and error alerts, and the emergency alert's white text colour on the emergency alert. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is 2.7:1 on the info tint, 2.3:1 on the emergency red and under 3:1 on the success, warning and error fills, under the 3:1 a focus indicator needs. The ring colours are about 11:1, 6.8:1, 6.3:1, 8.7:1 and 3.9:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-036: Alert status fills

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Gives the success, warning and error alerts a pale tint of the status colour, with a bar in the status colour and a dark text colour chosen for the tint.
- **PathAble changes:** These alerts fill the whole alert, body included, with the PathAble status colour (#1cae96, #f5a623, #dc3545), and set the text, heading, icon and links in the status text colour (#001a33, #001a33, #ffffff).
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: USWDS settings choose the status colours but always tint the alert with a pale shade of them. Every text pairing has at least 4.5:1 contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-037: Alert wraps long words

- **Component:** alert
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Leaves the alert body to break text only at spaces.
- **PathAble changes:** The body takes `overflow-wrap: break-word`, so a word breaks only when it does not fit its line.
- **Reason:** A long heading word, enlarged by browser text zoom on a narrow screen, ran out of the alert, where the white text of the emergency and error alerts landed on the page behind it.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-038: Alert status icon in normal flow

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the status icon as a `position: absolute` `::before` on the body.
- **PathAble changes:** The icon is a flex item of the body in normal flow, nudged by USWDS's optical offsets with `position: relative`, and its negative bottom margin gives back its height, so the heading and text sit beside it where USWDS puts them.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element larger than a quarter of the text's own box, so the contrast of a short lead-in such as "Warning:" or of a link was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-040: Alert status icon in forced colours

- **Component:** alert
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the status icon as a CSS mask over a background colour, which forced colours replace with Canvas, so the icon is not drawn and its indent is left empty.
- **PathAble changes:** In forced colours the icon takes `CanvasText`, with `forced-color-adjust: none`.
- **Reason:** The status icon must stay visible next to the heading and text in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-041: Alert with no status modifier is the info alert

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Gives an alert with no status modifier the neutral base alert look: a light grey bar on a lighter grey surface.
- **PathAble changes:** An alert with no status modifier takes the info alert's rules, so it looks like `pathable-alert--info`.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page makes info the default status, so an alert always shows one of the documented status colours, each with a declared text contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-042: Link visited colour

- **Component:** link
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws a visited link in the theme visited colour, Tech Teal, except inside a dark container, where `usa-dark-background` draws every link, visited or not, in the reverse colour #eef0f4 (see DEV-120).
- **PathAble changes:** A visited link that is not hovered or pressed takes the link colour, Tech Teal, at a specificity that beats the USWDS visited rule. The rest, visited, hover and active colours each read a custom property (`--pathable-on-dark-link`, `--pathable-on-dark-link-visited`, `--pathable-on-dark-link-hover`, `--pathable-on-dark-link-active`) whose fallback is the colour the link has outside a dark container; the dark container and the light surfaces set those properties (DEV-120).
- **Reason:** USWDS compiles the visited colour from the theme settings, so a theme override of `--pathable-color-link` would not reach a visited link and it would no longer match an unvisited one. A visited link in an alert body inside `pathable-dark-background` would otherwise be #eef0f4 on the alert's light background, far under the 4.5:1 text needs. Tech Teal is 7.0:1 on the info alert's tint, #edf5fd.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/set-link-from-bg.scss` and `packages/uswds-core/src/styles/mixins/typography/typeset.scss` (`typeset-link`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-043: Link focus ring colour on a surface

- **Component:** link
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws the focus outline of a link in the theme focus colour, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The outline takes the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour (Intelligent Jade, Shilling Silver, the error red and Tech Teal), so a link on those surfaces would have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-044: Collection heading typeface

- **Component:** collection
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Sets the collection heading in the font of the collection header typeset.
- **PathAble changes:** The heading takes the PathAble heading typeface, Fredoka, at normal weight (400).
- **Reason:** The approved brand heading typeface ships only Regular, and USWDS settings cannot set this heading's family and weight alone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-045: Collection body wraps long words

- **Component:** collection
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Leaves the body a flex item that does not shrink below its longest word and breaks text only at spaces.
- **PathAble changes:** The body takes `min-width: 0` and `overflow-wrap: anywhere`, which the heading, the description and the meta items, including an inline-block tag, inherit.
- **Reason:** At 200% text on a 375px screen a long word pushed the page sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-046: Collection tag meta item

- **Component:** collection
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Draws `.usa-collection__meta-item.usa-tag` as ink on base-lighter.
- **PathAble changes:** A meta item with `pathable-tag` is drawn as a PathAble tag, which supplies colour, padding, type and radius, with the tag's trailing margin and inline-block display.
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: the Collection and Tag pages draw it as a PathAble tag.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-047: Button right margin below mobile-lg

- **Component:** button
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Gives every button a right margin of 0.5rem, including below mobile-lg, where the button is 100% wide, so its margin box is wider than its container.
- **PathAble changes:** The button has no right margin below mobile-lg and the USWDS 0.5rem margin from mobile-lg.
- **Reason:** A full-width button with a right margin pushed the margin box past its container and the page scrolled sideways at narrow widths (<https://github.com/PathableAI-org/styles/issues/716>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-048: Accent-cool button text colour

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the accent-cool button, visited or not, with white text on the Bright Blue Brooks fill, which is 3.0:1.
- **PathAble changes:** The text, visited or not, takes the on-accent colour, #001a33, which is 5.9:1 on the fill. The fill and the hover and pressed colours stay as USWDS sets them.
- **Reason:** White text on Bright Blue Brooks is under the 4.5:1 that normal text needs.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-049: Secondary button text colour

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the secondary button with PathAble Blue, #00365c, text on the Intelligent Jade fill, which is 4.48:1.
- **PathAble changes:** The text takes the secondary action text colour, #001a33, which is 6.3:1 on the fill. The fill and the hover and pressed colours stay as USWDS sets them.
- **Reason:** PathAble Blue on Intelligent Jade is just under the 4.5:1 that normal text needs.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-050: Button focus ring colour on a surface

- **Component:** button
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the focus outline of a button 0.25rem (4 px) wide, solid, in the theme focus colour, Bright Blue Brooks (#4899e8), through a global element rule that this package does not include.
- **PathAble changes:** A button has a 2 px outline, in the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise, shown on keyboard focus and with `:focus-within`. USWDS keeps the 0.25rem outline offset.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour, so a button on those surfaces would have no visible focus indicator. The 2 px width is the shared PathAble focus ring that every control drawing its ring through `state-focus` uses, and it reaches 3:1 against the surface.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-051: Unstyled button focus ring colour on a surface

- **Component:** button
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the focus outline of an unstyled button in the theme focus colour, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The outline takes the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour, so an unstyled button on those surfaces would have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-052: Button touch target height

- **Component:** button
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Sizes a button by its padding and a line height of 1, so a button is 2.5rem high at the standard size.
- **PathAble changes:** At a viewport width of 39.99em or narrower, and on a device with a coarse pointer at any width, a button is at least 2.75rem high. The inline flex box and centring in the same rule repeat what USWDS already sets.
- **Reason:** A touch target needs about 44 px, which the USWDS height does not give.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-053: Card group side margins

- **Component:** card
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Pulls the card group out by half the card gap, a 0.5rem negative margin on the left and right, and gives each container the same margin back.
- **PathAble changes:** The group has no side margin, so it sits on its parent's edges. Each container keeps its own 0.5rem side margins.
- **Reason:** A group placed at the edge of the page reached 0.5rem past it on each side, which can scroll a narrow page sideways. The component page promises a group with no margin.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-054: Card fills its group and may shrink

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** From the flag breakpoint lays the card group out as a flex row, where a card with no width or column class is sized by its content and cannot shrink below its longest word.
- **PathAble changes:** A card in a card group has `width: 100%` and `min-width: 0`, at zero specificity, so it fills the group and a width or column utility on it still wins.
- **Reason:** With `min-width: 0` a long word, enlarged by browser text zoom, wraps inside the card instead of widening it past the group.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-055: Card heading wraps long words

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves the card heading to break text only at spaces.
- **PathAble changes:** The heading takes `overflow-wrap: break-word`, so a word breaks only when it does not fit its line.
- **Reason:** A long single word in the heading, enlarged by browser text zoom on a narrow screen, ran past the card.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-056: Card heading weight

- **Component:** card
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves the card heading at the browser's default heading weight, bold.
- **PathAble changes:** The heading has weight 400.
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the card heading weight. The weight decides what text-contrast measures: at 1.5rem (24px) the heading is large text at either weight and needs 3:1, but a heading made smaller than 24px at weight 400 is normal text and needs 4.5:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-057: Flag card layout needs a wide card

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** From the flag breakpoint, gives every flag card a 15rem media column beside the text, however narrow the card is.
- **PathAble changes:** The column layout applies from the flag breakpoint only when the card is at least 30rem wide, checked with a container query; otherwise a flag card stacks like a card with media. From the breakpoint a flag card is an inline-size query container with an intrinsic width of 30rem, or the viewport width if that is less, `min-width: 0` and `max-width: 100%`.
- **Reason:** In a narrow card, or with browser text zoom, the 15rem column left the text a column too narrow to read, and long words ran out of it. The threshold is in rem, so it grows with the root text size.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-058: Card button wraps inside its part

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves a button in a card header, body or footer at its own width, with a label that breaks only at spaces.
- **PathAble changes:** A button directly in a card part has `max-width: 100%` and `overflow-wrap: anywhere`, so it is never wider than the part's content box and a word breaks inside only when it alone is wider than the button.
- **Reason:** At 200% text on a 320px screen a long word in the label was wider than the part, and the label ran out of the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-059: Card exdent part button keeps its padding

- **Component:** card
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Gives every direct child of an exdent header, body or footer 2px of side padding, which replaces a button's own side padding there.
- **PathAble changes:** A `pathable-button` directly in an exdent part keeps its own side padding (1.25rem; 1.5rem for `--big`; none for `--unstyled`), and the 2px becomes an inset: a 2px left margin and a max-width 4px less than the part.
- **Reason:** A button in an exdent part looks and sizes as it does everywhere else, with its label clear of its edges. Filed under target-size because the register requires a claim family: the button's padding sets its size as a target. It is not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-060: Card container box sizing

- **Component:** card
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Includes the `border-box-sizing` mixin on `.usa-card__container`, which with the theme's border-box setting also gives every descendant `box-sizing: inherit`.
- **PathAble changes:** The container takes USWDS's other declarations and `box-sizing: border-box` on itself only; the card's own parts get border-box at zero specificity, and content a consumer places in a card keeps its own box sizing.
- **Reason:** Content placed in a card keeps the sizes it has outside one, and the container's height of 100% plus its borders stays inside the card instead of reaching into the margin below it. Filed under reflow because the register requires a claim family: it is a layout choice, not a fix for a measured reflow failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` and `packages/uswds-core/src/styles/mixins/layout/border-box-sizing.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-061: Card lone footer button margin

- **Component:** card
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Removes the right margin of `.usa-card__footer .usa-button:only-of-type`, any button in the footer that is the only one of its element type among its siblings, at any depth.
- **PathAble changes:** Removes the right margin only of a `pathable-button` that is the footer's direct, only child.
- **Reason:** A lone action button ends at the footer's content edge, as in USWDS, without the USWDS selector also reaching every button inside a button group in the footer, whose spacing and segmented joints rely on their own margins. Filed under target-size because the register requires a claim family: the margin spaces the button from other targets. It is not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-062: Icon list content wraps long words

- **Component:** icon-list
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-icon-list.scss
- **USWDS does:** Leaves the content block of an icon list item, a flex item, at its default minimum width, so it cannot shrink below its longest word.
- **PathAble changes:** The content block takes `min-width: 0` and `overflow-wrap: anywhere`, so it shrinks and breaks a word too long for it.
- **Reason:** At enlarged text on a narrow viewport, USWDS's content block would not shrink below its longest word and the page would scroll sideways. `anywhere`, unlike `break-word`, also lowers the minimum content width.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-icon-list/src/styles/_usa-icon-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-063: Icon list title weight

- **Component:** icon-list
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-icon-list.scss
- **USWDS does:** Leaves the title heading at the browser's default heading weight, bold.
- **PathAble changes:** The title takes the PathAble regular weight (400).
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the icon list title weight: they set only its font family. The weight decides what text-contrast measures: a title between 18.66px and 24px is large text when bold and needs 3:1, but normal text at weight 400 and needs 4.5:1. It is not a fix for a measured contrast failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-icon-list/src/styles/_usa-icon-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-064: Radio tile focus ring colour

- **Component:** radio
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-radio.scss
- **USWDS does:** The focus ring of a checked tile is the default USWDS focus colour, Bright Blue Brooks.
- **PathAble changes:** On a focused checked tile that is not disabled, the ring takes the PathAble ink colour. Width, style and offset stay as USWDS sets them.
- **Reason:** The tile is tinted rgba(1, 90, 118, 0.1), and Bright Blue Brooks on that tint is 2.55:1, under the 3:1 a focus indicator needs. Ink is 10.6:1 on the tint.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-radio/src/styles/_usa-radio.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-065: Radio circle in normal flow

- **Component:** radio
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-radio.scss
- **USWDS does:** Draws the circle as a `position: absolute` `::before` on the label.
- **PathAble changes:** The circle is a block in the label's normal flow with `position: relative`, pulled back over the label's start padding by a negative start margin, and its negative bottom margin gives back its height, so the label's size and text do not move and the circle sits where USWDS puts it.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element with an opaque background larger than a quarter of the text's own box, so the contrast of a short label was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-radio/src/styles/_usa-radio.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-066: Pagination list wraps

- **Component:** pagination
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Keeps the list on one row (`flex-flow: row nowrap`) and grows each item from 40em (`flex: 1 0 auto`).
- **PathAble changes:** The list wraps onto further rows with an 8 px row gap, and items do not grow.
- **Reason:** With 44 px touch targets a seven-item row is wider than a 375 px viewport, and at 200 % text wider than 768 px, so the page would scroll sideways. Growing items would stretch them across each wrapped row.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-067: Pagination focus ring

- **Component:** pagination
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Draws the link focus outline in the theme focus colour from its element styles.
- **PathAble changes:** The page buttons and arrow links draw a 4 px outline in `--pathable-surface-focus-ring`, falling back to Bright Blue Brooks; the pagination resets that variable to `initial` so the ring is drawn on its own white background.
- **Reason:** The package does not load USWDS element styles, so the ring is drawn here. A light ring set by a coloured surface behind the pagination would be 1.0:1 on the white background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-068: Pagination padding holds the focus ring

- **Component:** pagination
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sets no padding on the pagination and a 1rem top and bottom margin.
- **PathAble changes:** Top and bottom padding of 0.25rem, with the top and bottom margin each reduced by the same amount. At a viewport of 640 px or narrower, or on a coarse pointer, the bottom padding is 0.5rem and the bottom margin is reduced to match; the top is unchanged.
- **Reason:** The 4 px outline is drawn outside the controls and would sit on the surface behind the pagination, under 3:1 on a coloured one. Padding keeps it inside the white box; the reduced margin keeps the space taken the same.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-069: Pagination overflow mark box sizing

- **Component:** pagination
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sizes the overflow item as a 2.5rem content box.
- **PathAble changes:** The overflow item is `box-sizing: border-box`.
- **Reason:** Its 8 px padding made it 56 px tall instead of the 40 px item height. Filed under target-size because the register requires a claim family: the overflow mark is not a target, and this is a layout fix, not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-070: Pagination touch targets

- **Component:** pagination
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Leaves the page buttons and arrow links at the height their content gives them.
- **PathAble changes:** At 640 px or narrower, and on a coarse pointer, each button and link is `box-sizing: border-box` with a 2.75rem minimum width and height.
- **Reason:** Touch targets of at least 44 px are the PathAble guarantee for a small screen or a finger.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-071: Pagination arrow icon size

- **Component:** pagination
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sizes the arrow icon with px-to-rem(18px), which rounds to 1.13rem (18.08 px).
- **PathAble changes:** The arrow icons are exactly 1.125rem (18 px) wide and tall.
- **Reason:** The page guarantees 18 px. Filed under non-text-contrast because the register requires a claim family: it is an exact-size choice, not a fix for a measured contrast failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-072: Pagination arrow label stays on one line

- **Component:** pagination
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Leaves `usa-pagination__link-text` unstyled, so the visible "Previous" or "Next" label wraps like any text.
- **PathAble changes:** `pathable-pagination__link-text` has `white-space: nowrap`, so the label stays on one line beside its arrow icon.
- **Reason:** Keeps the label on one line inside the 40 px item. Filed under text-resize because the register requires a claim family: it is a layout choice, not a fix for a measured text-resize failure. A longer translated label widens the item instead of wrapping, and the list wraps onto further rows (DEV-066).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-073: Input group success border colour

- **Component:** input-prefix-suffix
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Draws the success group border in the theme's success colour.
- **PathAble changes:** The success group border takes the dark success colour, `success-dark`.
- **Reason:** The theme's success colour, Intelligent Jade, is 2.8:1 on white, and a state border needs 3:1 (issue #705). The dark jade is 5.3:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-074: Input group state focus ring offset

- **Component:** input-prefix-suffix
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Moves the focused input's outline offset out by the state border width, which leaves the ring flush against the 4px state border.
- **PathAble changes:** In an error or success group the focused input's outline offset is the state border width plus 1px.
- **Reason:** The default group keeps a 1px gap between its border and the focus ring. The same gap keeps the ring distinct from the state border.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-075: Input group width modifiers include the affix

- **Component:** input-prefix-suffix
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Caps the whole group at the input width named by a width modifier.
- **PathAble changes:** A width modifier caps the group at that width plus the input's affix-side padding (3rem) and the 2px border, so the width names the room left for the value.
- **Reason:** At 2xs the affix spilled out of the group and no value fit.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-076: Input affix text colour

- **Component:** input-prefix-suffix
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Colours the affix text with the base colour, Shilling Silver.
- **PathAble changes:** The affix text takes the muted text colour, `--pathable-color-text-muted`, Tech Teal.
- **Reason:** Shilling Silver is 1.3:1 on white (issue #619); Tech Teal is 7.71:1. The disabled look keeps its own colours.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-077: Input affix line height and media display

- **Component:** input-prefix-suffix
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Sets the affix line height to 0, so a text affix has a box 0px tall.
- **PathAble changes:** The affix takes `line-height: normal`, and an `svg` or `img` directly in it is `display: block`, so the box has the height of its text and an icon or image sets the height alone.
- **Reason:** The glyphs overflowed the 0px box, so contrast checkers could not measure the text and reported it obscured over the disabled grey background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-078: Range focus ring

- **Component:** range
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-range.scss
- **USWDS does:** Removes the input's outline on `:focus` and shows focus only on the thumb, which turns white with a 2 px ring in the theme focus colour.
- **PathAble changes:** Keeps the USWDS thumb treatment and adds the shared PathAble focus ring on the input: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The thumb's ring alone is a small mark that moves with the value. The outline around the whole slider is the same focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-range/src/styles/_usa-range.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-079: Search submit text hidden in place

- **Component:** search
- **Claim family:** name-role-state
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Hides `usa-search__submit-text` with `display: none` below 480px, which removes the icon-only button's only accessible name.
- **PathAble changes:** `pathable-search__submit-text` is visually hidden in place, as `pathable-sr-only` does, below 480px, and shows as block text from 480px.
- **Reason:** The button keeps its accessible name at every width.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-080: Search field and button flex sizing

- **Component:** search
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets no flex basis on the search field and lets the submit button shrink at every width.
- **PathAble changes:** The field has `flex: 1 1 50%`, and below 480px the submit button has `flex-shrink: 0`.
- **Reason:** A long translated label wraps instead of squeezing the field, and the icon-only button keeps its 3rem width in a very narrow row.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-081: Search touch-target height

- **Component:** search
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the field and button at 2rem tall at every width and pointer.
- **PathAble changes:** At a viewport 639.84px wide or narrower, or on a coarse pointer, the field and button inside the search are at least 2.75rem tall.
- **Reason:** A target needs 44px. Only a height is set, so the small modifier's width floor is kept.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-082: Search field right border

- **Component:** search
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets `border-right: none` on the search field, so the field has no boundary on its right.
- **PathAble changes:** The field keeps a 1px right border in the pathable-input border colour (`base-dark`). Its right corners stay square. In forced colours a disabled or `aria-disabled` field keeps the 2 px `GrayText` border on its right, like the other three sides.
- **Reason:** A field boundary needs 3:1 against the page on every side that identifies it, and the field is visible on all four sides at rest, hovered and focused.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-083: Search focus ring stacking

- **Component:** search
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the field and the button in source order, so the later sibling covers the neighbour's focus outline.
- **PathAble changes:** Whichever has focus is `position: relative` with `z-index: 1`. At rest both stay in normal flow, unpositioned.
- **Reason:** The focus ring must be visible on every side of the focused control, with at least 3:1 contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-084: Search submit focus offset in forced colours

- **Component:** search
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets `outline-offset: 0` on the focused submit button in forced colours, so the ring sits on the field's right border.
- **PathAble changes:** In forced colours, the focused submit button keeps a 0.25rem outline offset.
- **Reason:** The ring covered the field's right border, so the boundary was lost while the button had focus.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-085: Memorable date month select width

- **Component:** memorable-date
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-memorable-date.scss
- **USWDS does:** Sets the month select to 15rem wide (`units(card-lg)`, 240 px at a 16 px root font size), so it grows with the text size, inside a group that sizes to its content and cannot shrink.
- **PathAble changes:** The month group takes a 160 px (10rem) flex basis with `min-width: 0` so it can shrink, and the select fills it.
- **Reason:** At enlarged text on a narrow viewport, a 15rem select, 480 px at 200 % text, would force the fieldset wider than the viewport; a flex basis lets the group shrink when 10rem does not fit.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-memorable-date/src/styles/_usa-memorable-date.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-086: Site alert emergency focus ring colour

- **Component:** site-alert
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the focus ring of a link inside an emergency site alert in the default focus colour, Bright Blue Brooks.
- **PathAble changes:** The nested alert sets the ring colour to the status danger text colour (white) on the emergency site alert. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is 2.3:1 on the emergency red (#9c3d10), under the 3:1 a focus indicator needs. White is 6.8:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-087: Site alert emergency links take the text colour

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Styles only `usa-link` inside the alert, with a reverse link colour chosen for the emergency fill; a `pathable-link` is not styled by it.
- **PathAble changes:** Links with `pathable-link` in the emergency site alert, visited or not, take the alert's white text colour (`inherit`).
- **Reason:** The Tech Teal link colour is under 2:1 on the emergency red; white is 6.8:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`alert-status-body-styles`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-088: Site alert status icon in normal flow

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the status icon as a `position: absolute` `::before` on the nested alert body, with `left` set from the site alert padding.
- **PathAble changes:** The icon is a flex item of the body in normal flow, nudged by USWDS's optical offsets, as in the alert (DEV-038); the slim icon likewise. The rules are repeated with a doubled class so they out-rank the site-alert rules.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element larger than a quarter of the text's box, so the contrast of a short lead-in or a link was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-089: Site alert status icon in forced colours

- **Component:** site-alert
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the status icon as a CSS mask over a background colour, which forced colours replace with Canvas, so the icon is not drawn and its indent is left empty.
- **PathAble changes:** In forced colours the icon takes `CanvasText`, with `forced-color-adjust: none`.
- **Reason:** The status icon must stay visible next to the heading and text in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-090: Site alert list after the heading

- **Component:** site-alert
- **Claim family:** text-spacing
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Leaves the list's own top margin after the heading, and the nested body is a flex column, where margins do not collapse.
- **PathAble changes:** A list that follows the heading takes `margin-top: calc(1em - 0.5rem)`, so the gap is the larger of the two margins, as in normal flow.
- **Reason:** Without it the list's 1em top margin and the heading's bottom margin add up, a gap wider than the one in a block flow.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`alert-status-body-styles`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-091: Site alert no-heading lead-in weight

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Styles nothing for `usa-site-alert--no-heading`, which its emergency example uses; the body keeps the icon, padding and indent of a site alert with a heading.
- **PathAble changes:** With `pathable-site-alert--no-heading` the bold lead-in in the message takes the PathAble bold weight.
- **Reason:** The lead-in stands in for the heading, and its weight decides how its contrast is measured.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-site-alert/src/styles/_usa-site-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-092: Site alert with no status modifier is the info site alert

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Gives a site alert with no status modifier the base alert look, with no info rules.
- **PathAble changes:** A site alert with no status modifier takes the info site alert's rules, so it looks like `pathable-site-alert--info`.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page makes info the default status, so a site alert always shows one of the documented status looks (see DEV-041).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-site-alert/src/styles/_usa-site-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-093: Select focus ring

- **Component:** select
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Draws the select's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus` of a select that is not disabled.
- **PathAble changes:** The select takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the select would show only the browser's own focus ring. The shared ring is the focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-094: Select value wraps and the select grows

- **Component:** select
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Fixes the select at 2.5rem high (`units(5)`) with 0.5rem of padding, where the browser keeps the selected value on one line, so a long value at a larger text size is cut off behind the arrow. In the error state the 0.25rem border is drawn inside that fixed height.
- **PathAble changes:** Outside forced colours, a select without `multiple` has `height: auto`, a 2.5rem minimum height, `white-space: normal` and block padding sized so a one-line select is exactly 2.5rem high (at least 0.25rem). With `pathable-input--error`, the block padding is sized for the 0.25rem error border on both sides, so a one-line error select is 2.5rem high too. A multiple select and a select in forced colours keep the USWDS sizing.
- **Reason:** At 200 % text on a narrow viewport, the selected value must stay readable: it wraps and the select grows instead of clipping the text (WCAG 1.4.4). A multiple select already sizes itself to its list, and in forced colours the select is drawn natively and ignores the wrapping.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `%block-input-styles` in `packages/uswds-core/src/styles/placeholders/_forms.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-095: Select arrow drawn with ::picker-icon

- **Component:** select
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Sets `appearance: none` and draws the `unfold_more` arrow as a 1.25rem background image, 0.5rem from the right edge and centred vertically.
- **PathAble changes:** In browsers that support `appearance: base-select`, a select without `multiple`, outside forced colours, has `appearance: base-select`, no background image, `display: flex` with its value centred vertically and `position: relative`. Its `::picker-icon` draws the same icon as a black mask, 1.25rem square, 0.5rem from the right edge and centred vertically. The 2rem right padding stays, so the value wraps clear of the icon. Other browsers keep the USWDS background image.
- **Reason:** A background image on a `<select>` makes axe's colour-contrast result incomplete, so the contrast of the selected value cannot be decided (<https://github.com/PathableAI-org/styles/issues/736>); a mask on the pseudo-element does not.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-096: Select touch target height

- **Component:** select
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Sizes the select 2.5rem high (`units(5)`) at every width and pointer.
- **PathAble changes:** At a viewport width of 39.99em or narrower, and on a device with a coarse pointer at any width, a select is at least 2.75rem high.
- **Reason:** A touch target needs about 44 px, which the USWDS height does not give.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `%block-input-styles` in `packages/uswds-core/src/styles/placeholders/_forms.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-097: Summary box wraps a long word

- **Component:** summary box
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Sets no `overflow-wrap` on the box, so a word wider than the box runs past its border.
- **PathAble changes:** The box has `overflow-wrap: break-word`.
- **Reason:** An accessibility defect: at 200 % text on a 375 px viewport, a word wider than the box runs past its border and is cut off from the box it belongs to (WCAG 1.4.4, 1.4.10).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-098: Summary box link focus ring

- **Component:** summary box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Gives `usa-summary-box__link` the default USWDS focus ring, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The link uses the PathAble focus-state mixin, and the box sets the shared focus-ring colour to PathAble Blue (#00365c), which also stops a ring inherited from an enclosing background reaching the box.
- **Reason:** An accessibility defect: Bright Blue Brooks is 2.73:1 on the box background (#edf5fd), under the 3:1 a focus indicator needs; PathAble Blue is about 11:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-099: Summary box text edge margins

- **Component:** summary box
- **Claim family:** text-spacing
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Removes only the bottom margin of a `usa-list` that is the last child of the text, and the text's own vertical margins.
- **PathAble changes:** The first child of the text has no top margin and its last child no bottom margin, whatever the element, so a paragraph adds no space above or below.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page's text-margins guarantee makes the box's 24 px padding the only space round the text, whatever element starts or ends it. It is a layout choice, not an accessibility fix; it is filed under text-spacing, the family nearest to the text's vertical spacing, only because the register requires a claim family.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-100: Step indicator bars in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws each segment's bar as a background colour, upcoming, complete and current alike, and leaves it to the forced colour palette, which replaces every background with Canvas, so the bars disappear.
- **PathAble changes:** In forced colours each bar is a top border as thick as USWDS's bar height, from the same settings (0.5rem at the current ones), so it fills the same box (`box-sizing: border-box`): a dashed CanvasText border for an upcoming step, a solid CanvasText border for a complete step and a double Highlight border for the current step. There is no `forced-color-adjust: none`.
- **Reason:** The bars show where the person is in the process, so they must stay drawn and the three states must look different from one another in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-101: Step indicator counter circles in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws each segment circle as a background colour with a box-shadow ring, upcoming, complete and current alike, and leaves it to the forced colour palette, which replaces the background with Canvas and drops the shadow, so only the number remains.
- **PathAble changes:** In forced colours, with the counters or counters-sm modifier, each circle keeps its size and takes an outline drawn inside it, so the number does not move: a thin CanvasText ring for an upcoming step, a thicker CanvasText ring for a complete step and the thickest Highlight ring for the current step (0.125rem, 0.25rem and 0.375rem, or 0.0625rem, 0.125rem and 0.1875rem with counters-sm). There is no `forced-color-adjust: none`.
- **Reason:** The circles show each step's state, so each must stay a drawn circle and the three states must look different from one another in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-102: Step indicator heading counter in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws the circle around the current step's number in the heading as a background colour, which the forced colour palette replaces with Canvas, so the circle disappears.
- **PathAble changes:** In forced colours the circle takes a 0.125rem Highlight outline drawn inside it, so its size and the number's place do not change. There is no `forced-color-adjust: none`.
- **Reason:** The page guarantees the heading number as a circle, so it must stay drawn in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-103: Step indicator counters box sizing

- **Component:** step-indicator
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Designs the heading number and the segment circles for border-box and gets it from a global reset the package does not emit, and its border-box mixins do not cover them, so their padding is added to the 2.5rem (or 1.5rem) circle size.
- **PathAble changes:** The heading number and each segment circle are `box-sizing: border-box`, so the padding sits inside the circle and the number stays centred.
- **Reason:** The step indicator guarantees circles of 2.5rem and 1.5rem across, which the padding would otherwise enlarge, and the circle on a bar is positioned for its stated size.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-104: Step indicator segment grid

- **Component:** step-indicator
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Positions each segment's bar and counter circle absolutely over a segment whose label is in normal flow, and lets a long label widen its segment.
- **PathAble changes:** A segment is a grid with one `minmax(0, 1fr)` column, and its bar, circle and label share one cell, the bar and circle `position: relative` with USWDS's top and left offsets and the label in the same cell. At the default text size the bars, circles and labels render where USWDS draws them.
- **Reason:** axe reports the colour contrast of the label as incomplete when an absolutely positioned pseudo-element with a background sits on an ancestor, and the fixture check fails on incomplete results. The single column also keeps segments equal under enlarged text instead of overflowing the row (WCAG 1.4.4).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-105: Step indicator centred bars use margins

- **Component:** step-indicator
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Starts the centred first bar at `left: 50%` and ends the last at `right: 50%` of an absolutely positioned bar, and with no labels leaves the first and last bars the full width of their segments.
- **PathAble changes:** With the center modifier and a counters modifier, from 40em, the first bar takes `left: 0` and a 50% left margin and the last bar a 50% right margin, which a relatively positioned bar honours. With the center and no-labels modifiers the margins are 0.
- **Reason:** The bars are relatively positioned in the segment grid of DEV-104, where `right` has no effect and `left` only shifts the bar, so margins give the same centred bar.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-106: Side navigation current bar

- **Component:** side-navigation
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Draws the current-page bar in a darker colour, 4px in from the left below 40em, and hides it on a current link in a nested list.
- **PathAble changes:** The bar is a 0.25rem solid left border, in the theme link colour, on the bar's own zero-width, transparent-background box at the left edge of the current link, at every width and nesting level.
- **Reason:** The page guarantees the bar in the link text colour at every width and level, so the bar and the text read as one mark and a current link in a nested list is marked.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-107: Side navigation focus ring

- **Component:** side-navigation
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Leaves the browser default outline on a focused link.
- **PathAble changes:** A link focused with the keyboard has a 2px solid outline in `--pathable-surface-focus-ring`, falling back to the PathAble ink colour, with no offset.
- **Reason:** The default outline is not the design-system ring and is not guaranteed to be visible on every link, current or not. The theme focus ring colour is about 2.6:1 on the 1 px item dividers the ring crosses, so the ring is ink.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-108: Side navigation focus ring in forced colours

- **Component:** side-navigation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Leaves the browser default outline on a focused link.
- **PathAble changes:** In forced colours the focus ring of a link is `SelectedItem`, not the `Highlight` the other PathAble rings use there.
- **Reason:** The ring must use a palette colour that forced colours keep. Forced colours draw the 1 px item dividers in `CanvasText`, and the ring's top and bottom sit on them. Chromium's light palette gives `Highlight` as a translucent dark navy, about 1.1:1 against the black divider, so those sides were lost. `SelectedItem` is an opaque blue there, about 3.8:1 on the divider and 4.6:1 on Canvas. On some Windows contrast themes `SelectedItem` is the same colour as `Highlight`.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-109: Side navigation current bar in forced colours

- **Component:** side-navigation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Draws the bar with a background colour, which forced colours replace with Canvas, so the bar is not drawn.
- **PathAble changes:** The bar is drawn with a border (DEV-106), not a background colour, so forced colours keep it in a system colour with no `forced-color-adjust: none` and no forced-colours rule.
- **Reason:** The current page must still be marked by more than text weight, as the page guarantees the bar. The technique is the one for solid bars that mark a state in `packages/styles/AGENTS.md`, "Forced Colours".
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-111: Text input focus ring

- **Component:** text-input
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input.scss
- **USWDS does:** Draws the input's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus`.
- **PathAble changes:** The input takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the input would show only the browser's own focus ring. The shared ring is the focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input/src/styles/_usa-input.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-112: Textarea focus ring

- **Component:** text-input
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-textarea.scss
- **USWDS does:** Draws the textarea's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus`.
- **PathAble changes:** The textarea takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the textarea would show only the browser's own focus ring. It is the same ring as the input's (DEV-111).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-textarea/src/styles/_usa-textarea.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-113: Text input success border colour

- **Component:** text-input
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input.scss
- **USWDS does:** Draws the success input border in the theme's success colour.
- **PathAble changes:** The success input border takes the dark success colour, `success-dark`.
- **Reason:** The theme's success colour, Intelligent Jade, is 2.8:1 on white, and a state border needs 3:1. The dark jade is 5.3:1, as the error state uses `error-dark`.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input/src/styles/_usa-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-114: Slim footer address row gutters from mobile-lg to desktop

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Gives the slim footer's address row a negative side margin and each column of it side padding at every width.
- **PathAble changes:** From mobile-lg up to, but not including, desktop, the row's negative side margin and its columns' matching side padding are both removed. It renders unchanged except that the row no longer extends past its column.
- **Reason:** The columns stack in that range, so the gutter does nothing visible, but the margin is rem-based and poked past the address column, so the slim footer scrolled sideways with 200% text.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-115: Breadcrumb separator stays on its link's line

- **Component:** breadcrumb
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** From 480px draws each separator as an inline-block after the link, preceded by the word space in the markup, so when a link's last line fills its item the separator wraps onto a line of its own.
- **PathAble changes:** From 480px each item but the current page is `position: relative` (with `left: auto`, clearing the narrow layout's off-screen offset) and takes an end padding of 0.2578125em plus the separator's 2ex width. Its separator is absolutely positioned at its place in the line, with a 0.2578125em start margin (the width of a word space in Nunito) standing in for the word space, which now collapses, and moves down by the half-leading beyond a 1.5 line height plus 0.3em, which puts it within a pixel of the USWDS height at 100% to 200% text in Nunito, at any line height. The stylesheet now draws that gap, so markup with no space before `</li>`, such as the `@pathableai/react` `Breadcrumb`, shows the same gap as the fixtures.
- **Reason:** At 200% text a separator alone on a line split it from the link it follows and made the trail's hierarchy unclear (<https://github.com/PathableAI-org/styles/issues/1212>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-117: Footer primary link wrapping

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a primary nav link to break only at spaces.
- **PathAble changes:** A primary nav link (`a.pathable-footer__primary-link`, as in the default and slim footers) takes `overflow-wrap: anywhere`, so at any text size a word longer than its column breaks inside the column. The big footer's group headings, which share the class, are unchanged.
- **Reason:** From mobile-lg the nav items are a third of the row wide, and at 200% text a long word such as "Accessibility" did not fit and pushed the page sideways (<https://github.com/PathableAI-org/styles/issues/1278>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-118: Search submit button ring beside a disabled field

- **Component:** search
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the focused submit button's ring (2px, offset 0.25rem) to draw over whatever lies behind it, which on its left side is the disabled field's grey fill.
- **PathAble changes:** While the submit button is focused and the search field is disabled or `aria-disabled`, the field gets a white background strip along its right edge, as wide as the ring's offset plus twice its width (0.25rem + 4px, 8px), so the ring has white on both sides and the grey fill does not touch its outer edge. The ring's left side sits on white, and the field's own borders, including the 1px right border (DEV-082), are drawn over the strip. The ring's colour, width and offset are unchanged. The rule does not apply in forced colours, where the ring is drawn against system colours.
- **Reason:** The ring over the disabled fill measured about 1.8:1 and needs 3:1 on every side; over white it is 3.0:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-119: Footer secondary link wrapping

- **Component:** footer
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-footer.scss
- **USWDS does:** Leaves a big footer group link (`.usa-footer__secondary-link a`) to break only at spaces.
- **PathAble changes:** A big footer group link (`.pathable-footer__secondary-link a`) takes `overflow-wrap: anywhere`, so at any text size a word longer than its column breaks inside the column.
- **Reason:** From desktop the big footer's link groups are a quarter of an eight-column nav wide, and at 200% text words such as "assessment", "preparation" and "Accessibility" did not fit, so they ran across the gutter and were drawn over the next column's links at 1024 to 1100 px (<https://github.com/PathableAI-org/styles/issues/1303>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-footer/src/styles/_usa-footer.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-120: Dark background keeps text and links to its own surface

- **Component:** dark-background
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-dark-background.scss
- **USWDS does:** `usa-dark-background` colours every descendant `p` and `span` white and every descendant `a` in the pale reverse link colours (rest, visited, hover and active), at (0,1,1) and (0,2,1). These out-rank the colour of any component, so text and links on a light surface nested in the container, such as a card, a summary box or a `bg-white` block, are white or pale on white, about 1:1.
- **PathAble changes:** `pathable-dark-background` does not extend `usa-dark-background`, so none of those descendant rules apply. It sets USWDS's dark background colour and `color: white` on itself, and plain text inherits white. It sets `--pathable-on-dark-link`, `--pathable-on-dark-link-visited`, `--pathable-on-dark-link-hover` and `--pathable-on-dark-link-active` to the reverse link colours USWDS computes for that background, which `.pathable-link`, a bare `<a>` (at no specificity) and a link in a form read, with the colours a link has outside the container as fallbacks. It also sets `--pathable-on-dark-text` to white, which the hint, the error message, the checkbox and radio descriptions, the calendar day and the process list heading read, with their own colours as fallbacks. Every light surface resets those five properties to `initial`: every background utility that gives the brand text colour at least 4.5:1 (`bg-white`, `bg-base-lightest`, `bg-base-lighter` and the other light `bg-*` utilities, and their `hover:` variants while hovered), the card container, the summary box, the label of a tile that is white (unchecked, disabled or `aria-disabled`), the table, the breadcrumb, the pagination, the alert and the footer sections. Those that set no text colour of their own take the brand text colour inside the container, at no specificity, so a status colour or a text utility wins. The nearest container decides, so a dark container nested in a light surface nested in a dark container shows white text again. This replaces the patches DEV-014 (prose paragraph), DEV-039 (alert), DEV-110 (link on a light surface) and DEV-116 (card), and the link visited exclusion of DEV-042. The behaviour is stated once in `components/entry-point.md` ("The dark background").
- **Known limit:** recorded in `RECORDED_FINDINGS` in `harness/dark-background.mjs`, and only this. Text that sets its own dark colour, or no colour a light surface would reset, placed directly on the dark container instead of on a light surface, stays dark on it: checkbox and radio labels, outline and unstyled buttons (the dark variant is `pathable-button--inverse`), side navigation, table captions and the cells of a stacked table below the tablet breakpoint, the footer's return-to-top link, and the text colour utilities (`text-primary`, `text-ink`, `text-base-dark` and the others) with the inline elements inside them (`code`, `span`, `s`, `sub` and `sup`). The label of a checked or indeterminate, enabled checkbox tile, or a checked, enabled radio tile, is not reset: its translucent tint shows the dark container through it, so the label stays dark on a dark surface, and its description stays white. In two fixture groups, fixed-height boxes (`utilities-height-and-width`) and a line-height scale (`tokens-typesetting-line-height`), axe cannot determine the background, so it reports a result it cannot decide for white text; each also fails on the base CSS.
- **Reason:** A demonstrated text-contrast defect: text and links on a light surface inside the dark container were white or pale on white, and every component needed its own patch (<https://github.com/PathableAI-org/styles/issues/1344>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-dark-background/src/styles/_usa-dark-background.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-121: Accordion icon drawn on the button's pseudo-element

- **Component:** accordion
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/accordion/_wrapper.scss
- **USWDS does:** Draws the accordion's plus and minus icon as a background image of the button, with the button text over it.
- **PathAble changes:** The button has no background image. The icon is drawn on its `::after` as the USWDS mask icon (`remove` while expanded, `add` while collapsed) in the ink colour, at the size and place USWDS gives it, and not drawn in forced colours, where USWDS draws its own on `::before`.
- **Reason:** A background image under the button text makes axe's colour-contrast result incomplete, so the contrast of the button text cannot be decided, which the accessibility rule "an indeterminate result is never a pass" (`docs/testing/accessibility-claims.md`) treats as unverified; a mask on the pseudo-element does not (see <https://github.com/PathableAI-org/styles/issues/736> for the same defect on the select). Text contrast of the button text is an acceptance criterion of the accordion (<https://github.com/PathableAI-org/styles/issues/1160>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-accordion/src/styles/_usa-accordion.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-122: Accordion button brand font and inherited size

- **Component:** accordion
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/accordion/_wrapper.scss
- **USWDS does:** Sets the accordion's font family on the list (`typeset`) but not on the button, which keeps the browser's default button font. It relies on its normalize, which this package does not ship, to give the button `font-size: 100%` (the heading's size) and `line-height: 1.15`.
- **PathAble changes:** The button's `font-family` is the PathAble body font, `var(--pathable-font-body)`, as the error message and the site alert set it, and its `font-size` is `100%` and its `line-height` `1.15`, the values USWDS's normalize sets, so the label takes the heading's size. The bold weight USWDS sets is kept.
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: the button text renders in the fallback font, not the brand body font. Text contrast measures the text as rendered, so the font decides large text and weight. Without the inherited size the label renders at the browser's default button size (about 13.3 px), smaller than the panel text and not following the root font size, against the BRAND_RULES typography hierarchy.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-accordion/src/styles/_usa-accordion.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-123: Modal overlay is the outermost element

- **Component:** modal
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Its script wraps the overlay in `.usa-modal-wrapper`, which is shown and hidden by class and holds the stacking order and centred text. A forced-action overlay takes `pointer-events: none`, and the wrapper around it still receives the clicks.
- **PathAble changes:** There is no wrapper element. The overlay takes the wrapper's `z-index`, is hidden by `hidden`, and keeps its pointer events when it has `data-force-action="true"`.
- **Reason:** PathAble styles ship no JavaScript and key on attributes, not script classes. Without the wrapper, `pointer-events: none` would let a click on the scrim of a forced-action modal reach the page behind it. The stacking order keeps a focused control of the dialog from being covered by page content.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-124: Modal boxes are border-box

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Sizes the overlay, dialog and its parts with its global `box-sizing: border-box` rule.
- **PathAble changes:** The modal's own boxes set `box-sizing: border-box`, since this package ships no global rule.
- **Reason:** The overlay is 100% wide with padding, so as a content box it is wider than the viewport and the dialog is cut off at its edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-125: Modal heading weight

- **Component:** modal
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Leaves the heading at the browser's bold weight.
- **PathAble changes:** The heading takes the PathAble normal weight.
- **Reason:** An approved PathAble brand choice: the heading typeface ships only Regular, so bold would be synthesised.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-126: Modal dialog edge in forced colours

- **Component:** modal
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Sets the dialog apart from the scrim by background colour only.
- **PathAble changes:** In forced colours the dialog has a 2px `CanvasText` border.
- **Reason:** Forced colours replace both backgrounds with `Canvas`, so the dialog has no visible edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-127: Modal close icon colour

- **Component:** modal
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Draws the close button's icon in the theme `base` colour, and in ink on hover.
- **PathAble changes:** The icon takes the PathAble text colour at rest.
- **Reason:** The PathAble theme's `base` colour is a pale grey, under the 3:1 a graphic needs on the white dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-128: Modal dialog centring

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Centres the dialog as an inline block beside a full-height `::before` strut in the overlay.
- **PathAble changes:** The overlay is a flex column without the strut, and the dialog is centred with automatic block margins.
- **Reason:** A dialog as wide as the overlay wraps below the strut, so on a narrow screen it starts below the viewport.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-129: Modal close button inset

- **Component:** modal
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Puts the close button flush with the dialog's top and end edges.
- **PathAble changes:** The button sits 0.5rem inside both edges.
- **Reason:** The 2px focus ring is offset 0.25rem, so it reaches 6px past the button (at a 16px root font size); flush with the edges it is drawn on the dark scrim, where it cannot be seen. The 0.5rem inset holds the whole ring on the white dialog at any root font size from 8px.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-130: Modal at large text on narrow screens

- **Component:** modal
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Pads the overlay and the dialog's main part in rem at any width, breaks the dialog's text only at spaces, and hides the overlay's sideways overflow.
- **PathAble changes:** The overlay's side padding is at most 7.5vw and the main part's at most 10vw, which changes nothing at default text size from 320px. The main part is at most as wide as the dialog, and the dialog takes `overflow-wrap: break-word`, so only a word that cannot fit breaks. A footer button is at most as wide as the dialog and takes `overflow-wrap: anywhere`, which lets its label shrink.
- **Reason:** At 200% text on a narrow screen the rem padding leaves too little width, so words are broken or clipped and the content reaches past the dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-131: Header megamenu columns

- **Component:** header
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Lays the megamenu columns out with its `grid-row` and `grid-gap` classes.
- **PathAble changes:** The columns are a flex row from the desktop breakpoint and stack below it.
- **Reason:** The internal header file ships no layout grid classes.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-megamenu.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-132: Header mobile menu state

- **Component:** header
- **Claim family:** keyboard
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Opens the drawer and overlay when its script adds `.is-visible`, sliding the drawer in.
- **PathAble changes:** The drawer and overlay show while the menu button has `aria-expanded="true"`, without the slide, and the bar under them is hidden.
- **Reason:** The package ships no JavaScript, and a focusable logo or button covered by the overlay cannot be seen.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-133: Header at large text on narrow screens

- **Component:** header
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Sizes the drawer, the bar and the menu button with fixed rem widths and heights.
- **PathAble changes:** The drawer is at most as wide as the screen, the bar and menu button grow with their text, and long words break.
- **Reason:** At 200% text on a narrow screen the drawer is wider than the screen and text is clipped.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-134: Header focus ring and button font

- **Component:** header
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Draws a 0.25rem ring with no offset on focused buttons and primary links, leaves other links to its global focus outline, and relies on its base button font.
- **PathAble changes:** Header links and buttons take a 2px PathAble focus ring (`Highlight` in forced colours), inset in the submenu and primary items (outside the link in the desktop megamenu), buttons inherit the header font, and the menu button sits 0.5rem in from the end of the bar.
- **Reason:** The global styles are not shipped, so other links would draw the browser default ring, and a ring with no offset lies on a row divider or under the megamenu panel. Flush with the edge of the screen, the menu button's ring is cut off.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-135: Header secondary link colour

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Colours secondary links with the theme `base` colour.
- **PathAble changes:** Secondary links take `base-dark`.
- **Reason:** The PathAble theme's `base` colour is a pale grey that fails 4.5:1 on white.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-136: Header close icon

- **Component:** header
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Draws the close button icon as an image, replaced in forced colours by a masked `::before`.
- **PathAble changes:** The button holds the PathAble icon, which follows the text colour, and no `::before` icon is added.
- **Reason:** Both icons would be drawn in forced colours.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-137: Header drawer edge in forced colours

- **Component:** header
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Sets the drawer apart from the overlay by background colour only.
- **PathAble changes:** In forced colours the drawer has a 2px `CanvasText` outline just inside its box.
- **Reason:** Forced colours replace both backgrounds, so the drawer has no visible edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-138: Header logo size

- **Component:** header
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Makes the logo smaller below the desktop breakpoint, whose width is in `em`.
- **PathAble changes:** The logo keeps its desktop size at every width.
- **Reason:** Doubled text crosses the breakpoint, so the logo grows far less than the text does.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-139: Header navigation lists

- **Component:** header
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Relies on its normalize and list mixins for the navigation lists.
- **PathAble changes:** The primary, submenu and submenu lists have no markers, block margins or start padding.
- **Reason:** The normalize is not shipped, so bullets are drawn.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-140: Header close button inset

- **Component:** header
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Pulls the close button to the drawer edge with negative margins.
- **PathAble changes:** The button sits inside the drawer's padding.
- **Reason:** The focus ring is cut off by the scrolling edge of the drawer.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-141: Header megamenu side fill

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Fills the area beside the megamenu panel with two positioned pseudo-elements.
- **PathAble changes:** A box shadow spread and clipped to the panel height draws the fill, and the pseudo-elements are not drawn.
- **Reason:** With the pseudo-elements a contrast checker cannot determine the colour behind the links, so their contrast goes unchecked.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-megamenu.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-142: Header search float in the secondary navigation

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Floats the search form at desktop widths, also where it is a flex item.
- **PathAble changes:** The form in the secondary navigation does not float; the layout is unchanged.
- **Reason:** With the float a contrast checker places the bar above the field and cannot determine its contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-143: Header is a light surface

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Leaves the header without a background or text colour of its own.
- **PathAble changes:** The header is white with the PathAble text colour, and resets the dark background's text, link and focus ring properties.
- **Reason:** Inside `pathable-dark-background` the header's dark text would sit on the dark container.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-144: Combo box highlighted option

- **Component:** combo box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Fills and outlines the highlighted and chosen options through classes its script adds.
- **PathAble changes:** The option with `aria-selected="true"` is filled and has a 2px ring inside it, `Highlight` in forced colours.
- **Reason:** The styles ship no script, and the USWDS focus outline colour does not show on the fill.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-145: Combo box focus ring

- **Component:** combo box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Relies on its global focus outline, and draws the toggle and clear buttons at 60% opacity. Draws the list against the input, with no top border.
- **PathAble changes:** The input and both buttons have a 2px focus ring, and the buttons are opaque unless disabled. The list sits 4px below the input, with a top border.
- **Reason:** The global styles are not shipped, the opacity fades the ring with the button, and the list covers the ring of the input.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-146: Combo box button size

- **Component:** combo box
- **Claim family:** target-size
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Makes the toggle and clear buttons narrower and shorter than 44px, sized in rem and em.
- **PathAble changes:** Both buttons are 44px wide and at least 44px high at every text size, and the input is at least 46px high and padded to match.
- **Reason:** The buttons are too small a target for touch, and buttons that grow with the text leave the value no room.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-147: Combo box clear button

- **Component:** combo box
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Shows the clear button while its script marks the combo box as holding a choice.
- **PathAble changes:** The clear button is shown unless it has `hidden`.
- **Reason:** The styles ship no script.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-148: Combo box icons in forced colours

- **Component:** combo box
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Masks the toggle button itself and draws the clear icon as a fixed image.
- **PathAble changes:** Each icon is a masked `::before` of its button in `ButtonText`, `GrayText` when disabled.
- **Reason:** The mask shrinks the toggle and cuts off its focus ring, and the fixed image can vanish into the palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-149: Combo box list text colour

- **Component:** combo box
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Paints the list white and lets its text colour inherit.
- **PathAble changes:** The list has the PathAble text colour.
- **Reason:** Inside `pathable-dark-background` the inherited text is white on the white list.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-150: Pressed toggle button

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Has no toggle button: it draws the active colours only while a button is being pressed, or for the `usa-button--active` class.
- **PathAble changes:** A button with `aria-pressed="true"` takes the active colours of its variant and a 2px ring in its text colour: set 2px in from the edge, with the pressed fill showing between them and corners that follow the button's (2px inside the border of an outline button), drawn by an `::after` pseudo-element that leaves the box unchanged; or just outside the text of an unstyled button, which has no padding for a ring inside it. In forced colours it opts out of the forced palette and is drawn in system colours, with a `Highlight` border and ring (the outside ring alone when unstyled). A disabled button keeps its disabled look, and buttons in a segmented group are left as they are.
- **Reason:** An approved brand choice: a toggle button that is on reads as held down. Colour is not the only cue (WCAG 2.2 1.4.1), and the state stays visible in forced colours, which drop box shadows.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-151: Date picker calendar placement

- **Component:** date picker
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Shows the field wrapper and sets the calendar's position from its script, with no border on the calendar.
- **PathAble changes:** The wrapper is always shown, and the calendar sits 4px under it with a border.
- **Reason:** The styles ship no script, and the calendar would cover the focus ring of the input and have no edge on a white page.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-152: Date picker button size

- **Component:** date picker
- **Claim family:** target-size
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Makes the toggle and the calendar navigation buttons smaller than 44px in one direction, and pads them in px and em.
- **PathAble changes:** The toggle and the navigation buttons are at least 44px wide and high, the toggle has no fill, and the buttons that step through the years are 44px wide, which leaves the years the rest of the row.
- **Reason:** The buttons are too small a target for touch, and a fill behind the toggle lowers the contrast of its focus ring.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-153: Date picker icons

- **Component:** date picker
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Draws the icons as background images, gives a disabled button none, and in forced colours masks the buttons themselves.
- **PathAble changes:** Each icon is a masked `::before` of its button, `GrayText` in forced colours when disabled.
- **Reason:** A disabled button was blank, and the mask cuts off the focus ring of the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-154: Date picker selected date, month and year

- **Component:** date picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Fills the chosen date, month and year through classes its script adds, with `aria-selected` on the button.
- **PathAble changes:** The grid cell holds `aria-selected="true"`, and its button is filled with a bar under its text. The calendar is a dialog rather than `role="application"`, and the day, month and year tables are grids.
- **Reason:** `aria-selected` is not allowed on a button, the styles ship no script, and the fill alone tells the state by colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-155: Date picker today

- **Component:** date picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Gives today no style.
- **PathAble changes:** The date with `aria-current="date"` has a border.
- **Reason:** Today is not marked for a sighted user.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-156: Date picker unavailable dates

- **Component:** date picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Fades a disabled button to 60%.
- **PathAble changes:** An unavailable date, month or year is unfaded, dimmed by colour and struck through.
- **Reason:** The opacity fades a focus ring with the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-157: Date picker focus ring

- **Component:** date picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Relies on its global focus outline, and rings a focused date through a class its script adds.
- **PathAble changes:** Each button has a 2px ring inside it, white on a selected one.
- **Reason:** The global styles are not shipped, and the styles ship no script.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-158: Date picker months at large text

- **Component:** date picker
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Keeps three months in a row, and stacks them only below the mobile breakpoint.
- **PathAble changes:** Each row of months wraps when its months no longer fit, at any screen width.
- **Reason:** With large text the month names are cut off, overlap and run off a narrow screen.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-159: Date picker hover and press in forced colours

- **Component:** date picker
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** In forced colours, fills a calendar button on hover and press with `ButtonText`, or `GrayText` when disabled.
- **PathAble changes:** The calendar buttons have no fill on hover or press, and an enabled one has a `ButtonText` outline inside it unless it shows its focus ring.
- **Reason:** The fill is the colour of the button's text or icon, which disappears.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-160: Date picker dates of other months

- **Component:** date picker
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Dims the dates of the months before and after in `gray-warm-60`.
- **PathAble changes:** They take the base family's dark grade, `gray-cool-60`, the grey of the unavailable dates.
- **Reason:** `gray-warm-60` is outside the PathAble palette, and one calendar showed two different greys.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-161: Date range picker calendar stacking

- **Component:** date range picker
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/date-range-picker/_wrapper.scss
- **USWDS does:** Raises the open calendar only through a class its script adds.
- **PathAble changes:** The calendar of a date range picker is always stacked above what follows it.
- **Reason:** The styles ship no script, and the later field would be drawn over the start date's calendar.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-162: Date range picker range ends

- **Component:** date range picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-range-picker/_wrapper.scss
- **USWDS does:** Fills the other end of the range through its range classes, by colour alone, in `gray-2` text. In forced colours it adds a border that makes the date taller.
- **PathAble changes:** The other end of the range is filled with white text, a bar under it and a white focus ring, like the chosen date, and keeps the height of the other dates.
- **Reason:** The fill alone tells the state by colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-163: Date range picker dates within the range

- **Component:** date range picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-range-picker/_wrapper.scss
- **USWDS does:** Fills the dates within the range in `blue-10v`, by colour alone. In forced colours it adds a border that makes them taller.
- **PathAble changes:** They take the PathAble Blue tint `primary-lighter` and a dotted line under the text, and keep the height of the other dates.
- **Reason:** The fill alone tells the state by colour, and `blue-10v` is outside the PathAble palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
