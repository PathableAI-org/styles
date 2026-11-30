# Theming consumer guide

This guide covers two ways to customize colors in `@pathableai/react` and
explains how its automatic styles interact with those overrides. It assumes the
runtime API already exists; the full list of overridable tokens is in the
[token vocabulary reference](./token-vocabulary.md).

## 1. Override a few colors with `createTheme` + `ThemeProvider`

Use `createTheme` to resolve a partial override into a complete theme, then
scope it to a subtree with `ThemeProvider`:

```tsx
import { AppShell, ThemeProvider, createTheme } from '@pathableai/react'

const brand = createTheme({
  colors: { accent: '#7c3aed', actionPrimaryBg: '#7c3aed' },
})

;<ThemeProvider theme={brand}>
  <AppShell>…</AppShell>
</ThemeProvider>
```

`createTheme` deep-merges the partial with `defaultTheme` and returns a complete
`ThemeConfig`. The two tokens you name are overridden; every other token falls
through to the Pathable default. No CSS is written by hand — the provider emits
the resolved `--pathable-color-*` values and the existing components consume
them.

## 2. Extend `defaultTheme` directly

When you want to own the whole theme object, start from `defaultTheme` and
override individual keys with a spread:

```ts
import { defaultTheme } from '@pathableai/react'

const myTheme = {
  ...defaultTheme,
  colors: { ...defaultTheme.colors, accent: '#7c3aed' },
}
```

This is the spread-based alternative to `createTheme`: it starts from the full
default object and replaces only the keys you name. Both paths produce the same
kind of complete, resolved `ThemeConfig`.

## 3. Import the root stylesheet and use provider overrides

Import `@pathableai/react/styles.css` once in the application root. It loads
the default token layer (base CSS) and the utility CSS; each component brings
in its own component CSS. The `@pathableai/react` entry point loads no CSS:

```tsx
import '@pathableai/react/styles.css'
```

Use `ThemeProvider` for scoped or runtime overrides. The provider emits inline
custom properties, so its values override the root defaults without requiring
stylesheet ordering or hand-written CSS:

```tsx
import type { ReactNode } from 'react'
import { ThemeProvider, createTheme } from '@pathableai/react'

const brand = createTheme({ colors: { accent: '#7c3aed' } })

export function BrandedArea({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={brand}>{children}</ThemeProvider>
}
```

Applications importing `@pathableai/react` do not add their own
`@pathableai/styles` dependency or import its stylesheets: the root stylesheet
resolves the styles copy the components match. The `@pathableai/styles` root,
theme, component and utility imports remain available to CSS-only consumers.

Package CSS sits in cascade layers, so application-owned `:root` declarations
outside a layer override it regardless of stylesheet order.

`ThemeProvider` is the preferred path for scoped runtime overrides.

The public types and exports in `packages/react/src/theme/` own the runtime
API. `packages/styles/package.json` owns stylesheet subpaths.
