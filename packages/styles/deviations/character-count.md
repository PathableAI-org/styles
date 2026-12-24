# USWDS deviations: character count

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-character-count-1: Character count over-limit colour on a dark background

- **Component:** character count
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/character-count/_wrapper.scss
- **USWDS does:** Colours the count with `error-dark` while the value is over the limit.
- **PathAble changes:** Inside `pathable-dark-background` the count takes the container's text colour; elsewhere it stays `error-dark`.
- **Reason:** The dark error colour does not reach the text contrast minimum on the dark background. The words still say how far over the limit the value is.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-character-count/src/styles/_usa-character-count.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
