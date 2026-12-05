---
'@pathableai/styles': patch
---

`pathable-table-container--scrollable`: the cells of a table inside it now wrap,
where before each row stayed on one line. The table is at least as wide as its
longest word, and the container scrolls sideways only when the wrapped table is
still wider than it. To keep a column on one line, add the `text-no-wrap`
utility to its cells.
