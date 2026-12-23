# USWDS deviations: range

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-078: Range focus ring

- **Component:** range
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-range.scss
- **USWDS does:** Removes the input's outline on `:focus` and shows focus only on the thumb, which turns white with a 2 px ring in the theme focus colour.
- **PathAble changes:** Keeps the USWDS thumb treatment and adds the shared PathAble focus ring on the input: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The thumb's ring alone is a small mark that moves with the value. The outline around the whole slider is the same focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-range/src/styles/_usa-range.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
