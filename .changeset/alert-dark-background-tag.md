---
'@pathableai/styles': patch
---

A `pathable-tag` in an alert inside `pathable-dark-background` keeps its white
text. The alert's dark-background text rule now covers only the alert's own
text and paragraphs and spans with no `pathable-` class, so it no longer turns
a tag's text dark blue on its grey fill.
