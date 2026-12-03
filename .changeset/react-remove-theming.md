---
'@pathableai/react': minor
---

**Breaking change**: Removes the theming API and the tone and elevation types
from `@pathableai/react`.

- `createTheme`, `defaultTheme`, `ThemeProvider` and `themeColorToken` are no
  longer exported, nor are the `ThemeConfig`, `ThemeColors`, `DeepPartial`,
  `ThemeProviderProps` and `ColorScheme` types.
- The `TextTone`, `SurfaceTone`, `BorderTone` and `SurfaceElevation` types are
  no longer exported.

**Migration**:

- Remove `ThemeProvider` and the theme objects built with `createTheme` or
  `defaultTheme`. There is no replacement: components render with the
  `@pathableai/styles` default theme.
- Replace any use of the tone and elevation types with your own types.
