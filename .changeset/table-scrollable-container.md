---
'@pathableai/styles': patch
---

`pathable-table-container--scrollable`: its cells now wrap, so the table is at
least as wide as its longest word and the container scrolls only when the
wrapped table is still too wide. Holding a `pathable-table--sticky-header`
table, the container is at most 75vh tall and scrolls vertically, with the
header sticking to its top.
