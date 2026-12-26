---
'@pathableai/styles': patch
---

Adds the internal stylesheet `dist/internal/file-input.css`, which
`@pathableai/react`'s `FileInput` imports.

- It is in no entry point and its classes are not for consumers to apply.
- Importing it also gives every `input[type="file"]` on the page the USWDS
  file field spacing and removes its border.
