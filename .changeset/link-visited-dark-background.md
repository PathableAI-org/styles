---
'@pathableai/styles': patch
---

A visited `pathable-link` inside `pathable-dark-background` now takes the
reverse link colour, #eef0f4, like an unvisited one there, instead of Tech
Teal, which was under 2:1 on the dark background. This includes a link on a
light surface nested in the dark container, which already took the reverse
colour when unvisited. Links in an alert body keep their colours.
