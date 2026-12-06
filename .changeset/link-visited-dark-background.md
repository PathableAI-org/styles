---
'@pathableai/styles': patch
---

A visited `pathable-link` inside `pathable-dark-background` now takes the
reverse link colour, #eef0f4, like an unvisited one there, instead of Tech
Teal, which was 1.62:1 on the dark background. Links in an alert body keep
their colours. On a light surface nested in the dark container, such as a white
panel, a visited link now also takes #eef0f4 (1.14:1 on white, where it was
Tech Teal at 7.7:1), as an unvisited link there already did; keep links on such
a surface outside `pathable-dark-background` until that is fixed.
