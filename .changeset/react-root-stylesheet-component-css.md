---
'@pathableai/react': minor
---

**Breaking change**: `@pathableai/react/styles.css` now loads every component's
CSS once, in the order of the styles CSS manifest, and components no longer
import it. A component with an internal styles implementation, such as
`Accordion`, still imports its own internal stylesheet.

- A component renders the same whatever order components are exported or
  imported in. Before, that order could change which rule won, such as the
  width of a text input in a form.
- Every application now ships all component CSS, including components it does
  not use.

**Migration**: import `@pathableai/react/styles.css` once in the application
root. An application that already does needs no change.
