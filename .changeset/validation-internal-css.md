---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/validation.css`, holds the styles of a text
field with a checklist of requirements. It is not part of `styles.css`,
`components.css` or any entry point, and consumers should not use it. The
package's component index lists Validation as available only through
`@pathableai/react`.
