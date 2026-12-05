---
name: Table
slug: table
kind: static
summary: A data table with a shaded header row, bordered cells and a caption, for rows of values that share the same column headings.
styles-class: pathable-table
variants:
  - axis: border
    default: default
    values:
      - value: default
        description: Bordered cells and a shaded header row
        styles: none
        react:
          prop: border
          value: default
      - value: borderless
        description: No side borders, for a table that reads as text
        styles: pathable-table--borderless
        react:
          prop: border
          value: borderless
  - axis: density
    default: default
    values:
      - value: default
        description: 0.5rem by 1rem cell padding
        styles: none
        react:
          prop: density
          value: default
      - value: compact
        description: 0.25rem by 0.75rem cell padding, for dense data
        styles: pathable-table--compact
        react:
          prop: density
          value: compact
  - axis: rows
    default: default
    values:
      - value: default
        description: Every body row has a white background
        styles: none
        react:
          prop: rows
          value: default
      - value: striped
        description: Shaded odd rows, to follow a row across many columns
        styles: pathable-table--striped
        react:
          prop: rows
          value: striped
  - axis: layout
    default: default
    values:
      - value: default
        description: The table keeps its columns at every width
        styles: none
        react:
          prop: layout
          value: default
      - value: stacked
        description: Rows become blocks on a phone, each cell labelled
        styles: pathable-table--stacked
        react:
          prop: layout
          value: stacked
      - value: stacked-header
        description: Rows become blocks on a phone, the row header as a heading
        styles: pathable-table--stacked-header
        react:
          prop: layout
          value: stacked-header
  - axis: header
    default: default
    values:
      - value: default
        description: The header row scrolls away with the body
        styles: none
        react:
          prop: header
          value: default
      - value: sticky-header
        description: The header row stays in view while the body rows scroll
        styles: pathable-table--sticky-header
        react:
          prop: header
          value: sticky-header
react:
  export: Table
  props:
    - name: children
      description: The caption, header, body, rows and cells, as application content.
    - name: scrollable
      description: Wraps the table in the focusable scrolling container. Defaults to false.
    - name: ref
      description: A ref to the table element.
accessibility:
  families:
    text-contrast:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    non-text-contrast:
      not-applicable: 'The table draws no graphic or control boundary needed to understand or operate it: the native table structure and the cell text carry its rows and columns, as the borderless modifier shows.'
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    keyboard:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    name-role-state:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    target-size:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    reflow:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    text-resize:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    text-spacing:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    forced-colours:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    reduced-motion:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
guarantees:
  - id: type
    claim: The table text is Nunito at 1rem (the sm size) with a line height of 1.6 in dark blue (#00365c), and header cells have a line height of 1.4.
  - id: cell-box
    claim: 'Cells have a 1 px solid #00365c border, collapsed so neighbouring cells share one line, and 0.5rem of padding above and below and 1rem left and right.'
  - id: header-surface
    claim: 'Header cells have a #eef0f4 background and body cells a white background, with the text in both at a contrast of at least 12:1.'
  - id: table-margin
    claim: The table has a 1.25rem margin above and below and none at the sides, and its text is left aligned.
  - id: caption
    claim: The caption is left aligned Nunito bold at 0.93rem with 0.75rem of space between it and the table.
  - id: borderless
    claim: 'With the borderless modifier, cells have no left or right border, header cells have no top border, and header cells have a white background instead of #eef0f4.'
  - id: compact
    claim: With the compact modifier, cells have 0.25rem of padding above and below and 0.75rem left and right.
  - id: striped
    claim: 'With the striped modifier, the cells of every odd body row have a #f6f8f9 background, with the text at a contrast of at least 11:1.'
  - id: stacked
    claim: At a viewport narrower than 480 px, with the stacked modifier, each row is a block and each cell is on its own line preceded by the text of its data-label attribute.
  - id: stacked-header
    claim: At a viewport narrower than 480 px, with the stacked-header modifier, each row is a block as with stacked, and the row header is shown as a heading above the other cells of its row.
  - id: sticky-header
    claim: 'With the sticky-header modifier, inside the scrollable container, the container is at most 75 % of the viewport height and scrolls vertically, and the header cells stay at the top of the container while the body rows scroll beneath them.'
  - id: scroll-container
    claim: The scrollable container scrolls horizontally when its table is wider than it, and the table inside is never narrower than its content. Holding a sticky-header table, it also scrolls vertically.
  - id: scrollable-focus
    claim: The scrollable container is reachable by keyboard and shows a visible focus indicator when it has focus.
---

# Table

A data table with a shaded header row, bordered cells and a caption, for rows
of values that share the same column headings. Put the class on a `<table>`.
It adds no role: the native table semantics, with a `<caption>` and header
cells that have a `scope`, are what assistive technology reads.

## When to use

- Records the reader compares across columns, such as participants with their
  case worker, next appointment and status.
- A small set of figures that belong with the text around them, using the
  borderless modifier.

Use something else when:

- the data is a layout, not values with headings: use the layout grid
  utilities;
- the reader needs to sort the columns: sorting needs JavaScript and is not
  part of this component.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one use of the table. Copy the one closest
to what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class from each axis to `pathable-table`. The
modifiers from different axes combine, such as `pathable-table--compact` with
`pathable-table--striped`. The scrollable container is a separate element that
wraps the table; see Composition.

<!-- /package -->

<!-- package: react -->

Set at most one value on each of the `border`, `density`, `rows`, `layout` and
`header` props. The values from different props combine, such as
`density="compact"` with `rows="striped"`. Set `scrollable` to wrap the table
in the scrolling container; see Composition.

<!-- /package -->

<!-- variants -->

## Composition

<!-- package: styles -->

- Give every table a `<caption>` that names the data, such as "Upcoming
  appointments by participant". It is the table's accessible name. If a
  visible caption does not suit the design, hide it with `pathable-sr-only`;
  do not leave it out.
- Put column headers in a `<thead>` as `<th scope="col">` and the first cell
  of each body row as `<th scope="row">`. The remaining cells are `<td>`.
- A header cell of a row is also shaded, which is why a row header looks like a
  column header; keep the row header to the one cell that names the row.
- Stacked tables: put a `data-label` attribute on every `<th>` and `<td>` of
  the body, with the text of its column heading. The stacked layout shows that
  text above each value.
- Scrollable container: wrap the table in
  `<div class="pathable-table-container--scrollable" tabindex="0">`. The
  container scrolls a table that is wider than it and, with `tabindex="0"`, a
  keyboard user can focus it and scroll it.
- A table that can be wider than the page at a narrow width or at 200 % text
  goes in the scrollable container, so the page does not scroll sideways. The
  stacked layouts are the alternative for a phone. A sticky-header table goes
  in the scrollable container, where its header sticks to the top of the
  container.
- The table has no element classes. Put other components, such as buttons or
  links, inside cells as normal.

<!-- /package -->

<!-- package: react -->

- Table renders a `<table>` with `pathable-table`. The children are the
  caption, header, body, rows and cells.
- Give every table a `<caption>` that names the data, such as "Upcoming
  appointments by participant". It is the table's accessible name. Keep the
  caption visible; do not leave it out.
- Put column headers in a `<thead>` as `<th scope="col">` and the first cell
  of each body row as `<th scope="row">`. The remaining cells are `<td>`.
- A header cell of a row is also shaded, which is why a row header looks like a
  column header; keep the row header to the one cell that names the row.
- Stacked tables: put a `data-label` attribute on every `<th>` and `<td>` of
  the body, with the text of its column heading. The stacked layout shows that
  text above each value.
- Scrollable container: set `scrollable` to wrap the table in a container
  that scrolls a table wider than it. The component gives the container
  `tabindex="0"`, so a keyboard user can focus it and scroll it.
- A table that can be wider than the page at a narrow width or at 200 % text
  goes in the scrollable container (`scrollable`), so the page does not scroll
  sideways. The stacked layouts are the alternative for a phone. A
  sticky-header table goes in the scrollable container, where its header
  sticks to the top of the container.
- The table has no element classes. Put other components, such as buttons or
  links, inside cells as normal.
- Other `<table>` attributes and `className` go to the `<table>`, not the
  scrolling container; `className` is added after the component classes.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The rem figures scale with the root font size. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The caption, the header cells and their `scope`: the table's meaning for
  assistive technology.
- The `data-label` text of every cell in a stacked table.
- The `tabindex="0"` on a scrollable container.
- Sorting, loading states and row actions: these need script or markup this
  component does not provide.
- The accessibility claims hold on the white page surface the fixtures use.
  Text contrast on any other surface the application puts behind the table is
  the application's.
- A table wider than its column goes in the scrollable container, or uses a
  stacked layout, so the page does not scroll sideways at 320 px or with
  200 % text.
- The claims cover the table's own markup only. Links, buttons or other
  components put in cells carry their own claims.
- The data: realistic, short cell text, and the date and name formats.
  Personal data in a table needs the same minimisation as anywhere else.

<!-- /package -->

<!-- package: react -->

- The caption, the header cells and their `scope`: the table's meaning for
  assistive technology.
- The `data-label` text of every cell in a stacked table.
- Sorting, loading states and row actions: these need script or markup this
  component does not provide.
- The accessibility claims hold on the white page surface the fixtures use.
  Text contrast on any other surface the application puts behind the table is
  the application's.
- A table wider than its column goes in the scrollable container, or uses a
  stacked layout, so the page does not scroll sideways at 320 px or with
  200 % text.
- The claims cover the table's own markup only. Links, buttons or other
  components put in cells carry their own claims.
- The data: realistic, short cell text, and the date and name formats.
  Personal data in a table needs the same minimisation as anywhere else.

<!-- /package -->
