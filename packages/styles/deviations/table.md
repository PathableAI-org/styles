# USWDS deviations: table

The [register guide](README.md) says how these entries are kept and numbered.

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

## DEV-table-1: Table sorted header arrow and sort button

- **Component:** table
- **Claim family:** colour-alone
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-table.scss
- **USWDS does:** Shades a header cell that has `aria-sort`, and shows which column is sorted and which way only through the sort button its script adds. It also shades the sorted column's cells through `data-sort-active`.
- **PathAble changes:** A `thead th` with `aria-sort="ascending"` has an up triangle after its content, and with `aria-sort="descending"` a down triangle, in the header's text colour. The triangle is drawn with borders, has no text, and in forced colours is drawn in `CanvasText`. A `<button class="pathable-table__header-button">` in a head's header cell, which takes `usa-table__header__button`, reads as the header's text and fills the cell, with a focus outline in that colour, a target of at least 24 px and, where the cell has no `aria-sort`, a pair of border-drawn triangles. PathAble components do not set `data-sort-active`, so the sorted column's cells are not shaded.
- **Reason:** The package ships no JavaScript, so a static application that sets `aria-sort` needs a cue that is not colour alone (WCAG 2.2 1.4.1) and that stays in forced colours, which drop the shading. Leaving the cells unshaded keeps the striped and borderless looks unchanged.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-table/src/styles/_usa-table.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
