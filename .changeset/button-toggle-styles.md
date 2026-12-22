---
'@pathableai/styles': minor
---

Button: a `pathable-button` with `aria-pressed="true"` is now drawn in its variant's pressed (`:active`) colours with a ring in its text colour set in from the edge (just outside the text of an unstyled button), and with a highlight border and ring in forced colours. A disabled button and buttons in a segmented Button group look as before. The package ships no JavaScript, so the application sets the attribute; the toggle behaviour is available in `@pathableai/react` only for now.
