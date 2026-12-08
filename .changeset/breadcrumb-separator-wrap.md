---
'@pathableai/styles': patch
---

`pathable-breadcrumb` now keeps each separator on the line of the link it
follows, instead of wrapping it onto a line of its own when the link fills its
line. This showed from 480px in trails with long labels, for example at 200%
text. The gap before each separator is now drawn by the stylesheet, so markup
without a space before `</li>` gets the same gap as markup with one.
