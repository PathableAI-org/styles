---
'@pathableai/react': minor
---

Adds the `FileInput` component, a field for choosing one or several files.

- It previews what is selected and names it in a status region.
- A file of a type that `accept` does not allow is removed from the field, which
  is marked invalid with a message.
- The files are read from the input, its `onChange` event or the form; no prop
  sets them.
