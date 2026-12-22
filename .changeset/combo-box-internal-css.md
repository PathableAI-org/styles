---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/combo-box.css`, holds the styles of a combo
box: a text field with a clear button, a list button and a list of options. It
is not part of `styles.css`, `components.css` or any entry point, and consumers
should not use it.
