---
'@pathableai/styles': patch
---

`pathable-link` on a light surface nested in `pathable-dark-background` (the
`bg-white` utility, card container, summary box, table cells, breadcrumb and
pagination) now takes the link colours it has outside the dark background,
at rest, visited, hovered and pressed, instead of the pale reverse colour that
was 1.14:1 on white.
