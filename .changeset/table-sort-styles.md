---
'@pathableai/styles': minor
---

Table: a `thead th` with `aria-sort="ascending"` or `aria-sort="descending"` in a `pathable-table` now has an up or down arrow after its content, in addition to its shading, which is now a documented guarantee. A `<button>` placed directly in a header cell of the table's `<thead>` now reads as the header text, with a visible focus indicator, a target of at least 24 px and, in a column without `aria-sort`, an icon of up and down triangles. This applies to any button there; wrap one that does something else in another element. The package ships no JavaScript, so the application handles the press, sets the attribute and orders the rows; sortable columns are available in `@pathableai/react` only for now.
