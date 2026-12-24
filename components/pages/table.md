---
name: Table
slug: table
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: interactive
    visibility: public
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
  client-only:
    - sortable-buttons
    - sortable-buttons-unsorted
  props:
    - name: children
      description: The caption, header, body, rows and cells, as application content.
    - name: scrollable
      description: Wraps the table in the focusable scrolling container. Defaults to false.
    - name: ref
      description: A ref to the table element.
    - name: sortableColumns
      description: 'The zero-based positions, in the head row, of the header cells whose columns sort. A non-empty list makes the table sortable.'
    - name: defaultSort
      description: 'Sortable only. The sort at first when the table holds its own state: `{ column, direction }`, or `null` for none. Give the rows in its order.'
    - name: sort
      description: 'Sortable only. The sort now when the application holds it: `{ column, direction }`, or `null` for none. Use it instead of `defaultSort`, with `onSortChange`. Give the rows in its order.'
    - name: onSortChange
      description: 'Sortable only. Called with the new `{ column, direction }` each time a sort button is pressed, whether the table or the application holds the state.'
accessibility:
  regions:
    - id: sorted-arrow
      fixture: sortable-sorted
      selector: 'thead th[aria-sort]'
      pseudo: after
    - id: unsorted-header
      fixture: sortable
      selector: 'thead th:first-child'
    - id: sorted-header
      fixture: sortable-sorted
      selector: 'thead th:first-child'
    - id: button-sorted-arrow
      fixture: sortable-buttons
      selector: 'thead th[aria-sort]'
      pseudo: after
    - id: button-unsorted-up
      fixture: sortable-buttons
      selector: 'thead th:nth-child(2) button'
      pseudo: before
    - id: button-unsorted-down
      fixture: sortable-buttons
      selector: 'thead th:nth-child(2) button'
      pseudo: after
    - id: button-sorted-header
      fixture: sortable-buttons
      selector: 'thead th:first-child'
    - id: button-unsorted-header
      fixture: sortable-buttons-unsorted
      selector: 'thead th:first-child'
  families:
    text-contrast:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
    non-text-contrast:
      cases: [sortable-buttons, sortable-buttons-unsorted, sortable-sorted]
      regions:
        [
          sorted-arrow,
          button-sorted-arrow,
          button-unsorted-up,
          button-unsorted-down,
        ]
    colour-alone:
      cases:
        [sortable, sortable-buttons, sortable-buttons-unsorted, sortable-sorted]
      cues:
        sortable-buttons: An arrow after the text of the sorted header cell's button.
        sortable-buttons-unsorted: A pair of up and down triangles in each sort button, and no arrow.
        sortable: No arrow in the header cell.
        sortable-sorted: An arrow after the text of the sorted header cell.
      distinct:
        - [unsorted-header, sorted-header]
        - [button-unsorted-header, button-sorted-header]
    focus-visible:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
          stacked,
          stacked-header,
          sticky-header,
          striped,
        ]
      regions:
        [
          sorted-arrow,
          button-sorted-arrow,
          button-unsorted-up,
          button-unsorted-down,
        ]
      distinct:
        - [unsorted-header, sorted-header]
        - [button-unsorted-header, button-sorted-header]
    reduced-motion:
      cases:
        [
          borderless,
          compact,
          default,
          scrollable,
          sortable,
          sortable-buttons,
          sortable-buttons-unsorted,
          sortable-sorted,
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
    claim: With the sticky-header modifier, the header cells stay at the top of the scrolling area while the body rows scroll beneath them. Inside the scrollable container, the container is at most 75 % of the viewport height and scrolls vertically, and the header cells stay at the top of the container.
  - id: scroll-container
    claim: The scrollable container scrolls horizontally when its table is wider than it. Its cells wrap, and the table inside is never narrower than its longest word. Holding a sticky-header table, it also scrolls vertically.
  - id: scrollable-focus
    claim: The scrollable container is reachable by keyboard and shows a visible focus indicator when it has focus.
  - id: sorted
    claim: 'A header cell in the head with aria-sort has a #b6d6f6 background with its text in #00365c at a contrast of at least 7:1. With aria-sort="ascending" an up arrow follows its content, and with aria-sort="descending" a down arrow, drawn in the text colour with no text of its own, and in forced colours in the system text colour.'
  - id: sort-button
    claim: 'A button with the pathable-table__header-button class in a header cell of the head reads as the header text, with no background or border, is at least 24 by 24 px and shows a visible focus indicator. In a cell without aria-sort it also shows a pair of up and down triangles, drawn with no text of their own; in a cell with aria-sort it shows only the arrow of that cell.'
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
  utilities.

<!-- package: styles -->

A table whose columns the reader sorts is available in `@pathableai/react`
only for now.

<!-- /package -->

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

Set `aria-sort="ascending"` or `aria-sort="descending"` on the `<th>` of the
column the rows are sorted by, and give the rows in that order. The header
cell is shaded and shows an arrow. Set it on one header cell at most.

A `<button type="button">` with `pathable-table__header-button` in a header
cell of the `<thead>` is a sort button: it reads as the header text and, in a
column that is not sorted, shows an icon of up and down triangles. The
application handles the press. A button without the class is not styled as a
sort button.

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
  stacked layouts are the alternative for a phone. A sticky-header table in
  the scrollable container sticks its header to the top of the container
  instead of the page.
- The one element class is `pathable-table__header-button`, for a sort
  button. Put other components, such as buttons or links, inside cells as
  normal.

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
- Put other components, such as buttons or links, inside cells as normal.
  The sort buttons take the `pathable-table__header-button` class from the
  component.
- Sortable columns: set `sortableColumns` to the positions of the header cells
  to sort by, counting from 0 in the first row of `<thead>`. Keep one row of
  headers and no `colSpan` or `rowSpan` there. After hydration each of those
  header cells holds a button with the header's content; a press sorts that
  column ascending, and a second press reverses it. The sorted header cell has
  `aria-sort` and shows an arrow. Do not put a link or a button inside a
  sortable header cell. Sortable columns cannot be combined with the
  `stacked` or `stacked-header` layout.
- Rows are sorted within each `<tbody>` whose children are all `<tr>`
  elements; write the rows there as `<tr>`, not as your own row components. A
  cell sorts by its `data-sort-value` if set, such as an ISO date, and by its
  text otherwise. Numbers inside text compare by value and case is ignored. A
  cell whose text is not in its children, such as one your own component
  renders from props, needs `data-sort-value`.
- Other `<table>` attributes and `className` go to the `<table>`, not the
  scrolling container; `className` is added after the component classes.

<!-- /package -->

Inside `pathable-dark-background`, the table caption, and the cells of a stacked table on a narrow screen, keeps its own dark colour, so put it on a light surface (a `bg-white` block or a card) inside the dark container; there it keeps the colours it has outside the container, and the rest of the component's text and links are white and pale on the dark surface.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The rem figures scale with the root font size. The pixel figures on this page
assume a 16 px root font size.

<!-- package: styles -->

The `sortable-buttons-unsorted` state shows the sort buttons with no column
sorted, and `sortable-buttons` in a table sorted by Participant.

<!-- /package -->

<!-- package: react -->

A sortable table reaches two states only after hydration,
`sortable-buttons-unsorted`, with no column sorted, and `sortable-buttons`,
sorted by Participant: each sortable header cell holds a sort button with the
`pathable-table__header-button` class. The server renders plain header cells.

<!-- /package -->

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The caption, the header cells and their `scope`: the table's meaning for
  assistive technology.
- The `data-label` text of every cell in a stacked table.
- The `tabindex="0"` on a scrollable container.
- Sorting: the order of the rows, and `aria-sort` on the sorted column's header
  cell. The package ships no script; sortable columns are available in
  `@pathableai/react` only for now.
- Loading states and row actions: these need script or markup this component
  does not provide.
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
- With sortable columns, the order of the rows you give: the order of
  `defaultSort` or `sort`, which the server renders as it is. Give a
  `data-sort-value` where the text does not sort in the right order, such as a
  date.
- Loading states and row actions: these need script or markup this component
  does not provide.
- Client code is only in the sorting part, which Table renders only when
  `sortableColumns` is not empty. Without it Table is a server component with
  no client code. Before hydration a sortable table renders the rows as given,
  with plain header cells and `aria-sort` on the initially sorted column. A
  controlled table (`sort` with `onSortChange`) needs a client component to
  hold the state.
- The data: realistic, short cell text, and the date and name formats.
  Personal data in a table needs the same minimisation as anywhere else.

<!-- /package -->
