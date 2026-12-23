---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/date-picker.css`, holds the styles of a date
picker: a text field with a button and a calendar of days, months and years. It
is not part of `styles.css`, `components.css` or any entry point, and consumers
should not use it.
