---
'@pathableai/styles': minor
---

Table: a `thead th` with `aria-sort="ascending"` or `aria-sort="descending"` in a `pathable-table` now has an up or down arrow after its content, in addition to its shading, which is now a documented guarantee. A new class, `pathable-table__header-button`, makes a `<button>` in a header cell of the table's `<thead>` read as the header text, with a visible focus indicator, a target of at least 24 px and, in a column without `aria-sort`, an icon of up and down triangles. The package ships no JavaScript, so the application handles the press, sets the attribute and orders the rows; sortable columns are available in `@pathableai/react` only for now.
