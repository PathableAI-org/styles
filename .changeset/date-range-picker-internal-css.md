---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/date-range-picker.css`, holds the styles of a
date range picker: a start date and an end date, each a text field with a button
and a calendar that shows the chosen range. It is not part of `styles.css`,
`components.css` or any entry point, and consumers should not use it.
