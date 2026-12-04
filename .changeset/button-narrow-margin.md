---
'@pathableai/styles': patch
---

A `pathable-button` no longer has a right margin below a viewport width of 30em,
where it fills its row. The margin and the full width together made a bare
button wider than its container and the page scrolled sideways at 375 px with
200 % text. From 30em the button keeps its 0.5rem right margin.
