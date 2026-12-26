---
'@pathableai/styles': patch
---

The component index, `components/index.md`, now lists Time picker as available
only through `@pathableai/react`. A new internal file,
`dist/internal/time-picker.css`, holds its styles; it is not part of any entry
point, and consumers should not use it.
