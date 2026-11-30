---
'@pathableai/react': minor
---

**Breaking change**: Removes every component export except `ThemeProvider`
from `@pathableai/react`, and the entry point no longer loads any CSS.

- Importing `@pathableai/react` no longer brings in the theme tokens, fonts,
  component CSS or utility CSS.

**Migration**:

- Import `@pathableai/react/styles.css` once in your application root for the
  base CSS (tokens and font faces) and the utility CSS.
- Remove any `import '@pathableai/react'` that was there only to load CSS.
- Replace each removed component with the official component of the same
  purpose that the installed version exports, or with the matching
  `@pathableai/styles` markup. There is no one-to-one replacement for every
  removed component.
