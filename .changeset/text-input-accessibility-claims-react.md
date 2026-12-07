---
'@pathableai/react': patch
---

The generated guidance for `TextInput` gains an example with
`aria-disabled="true"`, which stays in the tab order. Its The consumer owns
says that `aria-disabled` does not stop the value changing, so the application
must, and that the application explains in nearby visible text why a field is
disabled, since the disabled state is shown by colour alone.
