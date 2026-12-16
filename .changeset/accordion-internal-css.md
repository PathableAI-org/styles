---
'@pathableai/styles': patch
---

The internal file `dist/internal/accordion.css` now holds the styles of the
accordion in place of the placeholder rule: a single-open and a multiple-open
accordion, with a bordered variant, and the plus and minus icon at the end of
each heading button. It is not part of `styles.css`, `components.css` or any
entry point, and consumers should not use it.
