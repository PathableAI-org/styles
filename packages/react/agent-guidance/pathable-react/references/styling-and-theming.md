# Styling and theming

## Import the root stylesheet once

Import `@pathableai/react/styles.css` once, in the application root. It loads
the base CSS (tokens and font faces) and the utility CSS of the
`@pathableai/styles` copy that `@pathableai/react` resolves. Components never
import base or utility CSS, so a missing root import is an error.

```tsx
import '@pathableai/react/styles.css'
```

- Component CSS arrives with each component. The `@pathableai/react` entry
  point itself loads no CSS.
- Do not add an `@pathableai/styles` dependency or import its stylesheets in
  an application that uses `@pathableai/react`; the root stylesheet already
  resolves the styles version the components match.
- For a custom scoped theme, create it with `createTheme` and render the
  affected subtree inside `ThemeProvider`.
- Provider values are inline custom properties, so they override the root
  defaults while content outside the provider retains the default theme.
- Package CSS sits in cascade layers, so application-owned `:root` token
  declarations outside a layer override it regardless of stylesheet order.

Do not import private stylesheet paths.

```tsx
import type { ReactNode } from 'react'
import { ThemeProvider, createTheme } from '@pathableai/react'

const theme = createTheme({ colors: { accent: '#7c3aed' } })

export function BrandedArea({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>
}
```

## Prefer semantic APIs

- Prefer component props for tone, surface, border, elevation, width, spacing,
  and layout when the installed type exposes them.
- Use semantic theme keys such as `accent`, `surface`, and `textMuted`. Do not
  invent visual aliases such as `prettyBlue`. Declare `--pathable-color-*`
  variables on `:root` only for an intentional application-wide theme;
  otherwise use `ThemeProvider` for scoped overrides.
- Do not hardcode brand colors or typography when an existing semantic token
  expresses the intent.
- Preserve accessible contrast when customizing a theme. Generated color sets
  require human review before they are treated as official brand themes.

## Extend deliberately

Components add their required `pathable-*` classes. Do not repeat those base
classes or invent component modifiers.

Use `className` for application-specific styling or a shipped utility only when
the component has no suitable semantic prop. Consumer classes are appended to
the component's classes; they must not replace or undermine required behavior,
semantics, or focus styling.
