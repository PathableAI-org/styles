# USWDS deviations: prose

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-013: Prose text colour

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** Sets no colour on prose, so its text takes the inherited body colour.
- **PathAble changes:** Prose sets the theme text colour, PathAble Blue (#00365c), through `--pathable-surface-text` and `--pathable-color-text`, so it follows a containing surface.
- **Reason:** PathAble Blue is the approved brand colour, and containers set the hook so prose takes their text colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-prose/src/styles/_usa-prose.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-015: Prose heading weight

- **Component:** prose
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-prose.scss
- **USWDS does:** Sets prose headings h1 to h5 bold through the `h1` to `h5` heading mixins, which `usa-prose` includes.
- **PathAble changes:** Prose headings h1 to h5 have weight 400.
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the prose heading weight alone. It changes what text-contrast measures: headings under 24px are normal-weight text and need 4.5:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/typography/headings.scss`, included by `packages/usa-prose/src/styles/_usa-prose.scss`, in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
