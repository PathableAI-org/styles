# USWDS deviations: accordion

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-121: Accordion icon drawn on the button's pseudo-element

- **Component:** accordion
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/accordion/_wrapper.scss
- **USWDS does:** Draws the accordion's plus and minus icon as a background image of the button, with the button text over it.
- **PathAble changes:** The button has no background image. The icon is drawn on its `::after` as the USWDS mask icon (`remove` while expanded, `add` while collapsed) in the ink colour, at the size and place USWDS gives it, and not drawn in forced colours, where USWDS draws its own on `::before`.
- **Reason:** A background image under the button text makes axe's colour-contrast result incomplete, so the contrast of the button text cannot be decided, which the accessibility rule "an indeterminate result is never a pass" (`docs/testing/accessibility-claims.md`) treats as unverified; a mask on the pseudo-element does not (see <https://github.com/PathableAI-org/styles/issues/736> for the same defect on the select). Text contrast of the button text is an acceptance criterion of the accordion (<https://github.com/PathableAI-org/styles/issues/1160>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-accordion/src/styles/_usa-accordion.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-122: Accordion button brand font and inherited size

- **Component:** accordion
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/accordion/_wrapper.scss
- **USWDS does:** Sets the accordion's font family on the list (`typeset`) but not on the button, which keeps the browser's default button font. It relies on its normalize, which this package does not ship, to give the button `font-size: 100%` (the heading's size) and `line-height: 1.15`.
- **PathAble changes:** The button's `font-family` is the PathAble body font, `var(--pathable-font-body)`, as the error message and the site alert set it, and its `font-size` is `100%` and its `line-height` `1.15`, the values USWDS's normalize sets, so the label takes the heading's size. The bold weight USWDS sets is kept.
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: the button text renders in the fallback font, not the brand body font. Text contrast measures the text as rendered, so the font decides large text and weight. Without the inherited size the label renders at the browser's default button size (about 13.3 px), smaller than the panel text and not following the root font size, against the BRAND_RULES typography hierarchy.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-accordion/src/styles/_usa-accordion.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
