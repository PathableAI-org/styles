---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/modal.css`, holds the styles of a modal
`<dialog>` with a large size and a forced-action form, with the scrim on its
backdrop. It is not part of `styles.css`, `components.css` or any entry point,
and consumers should not use it. The package's component index lists Modal as
available only through `@pathableai/react`.
