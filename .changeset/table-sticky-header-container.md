---
'@pathableai/styles': patch
---

`pathable-table-container--scrollable` holding a `pathable-table--sticky-header`
table is now at most 75vh tall and scrolls vertically, so the header sticks to
the top of the container. Before, the container hid vertical overflow and the
header could not stick inside it.
