---
'@pathableai/react': minor
---

`Table` can sort its columns: pass `sortableColumns`, with `defaultSort` for a table that holds its own sort, or `sort` and `onSortChange` to hold it in your application. Sortable header cells hold a button after hydration, the sorted one has `aria-sort`, and a cell sorts by `data-sort-value` or its text. Sortable columns cannot be combined with the `stacked` or `stacked-header` layout. A `Table` without `sortableColumns` is unchanged.
