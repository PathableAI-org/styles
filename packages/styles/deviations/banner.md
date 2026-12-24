# USWDS deviations: banner

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-banner-1: Banner layout without the grid and media block classes

- **Component:** banner
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/banner/_wrapper.scss
- **USWDS does:** Lays the header and the two guidance blocks out with its `grid-row`, `grid-col-*` and `usa-media-block` classes, and shows the US flag.
- **PathAble changes:** The banner shows no flag. The header text group takes the space beside the button, the guidance blocks are a flex row from the tablet breakpoint and stack below it, each icon sits beside its text at 2.5rem, long words break, and below the tablet breakpoint the first line of the header is 1rem high.
- **Reason:** The internal banner file ships no layout grid or media block classes, the flag is US-government branding, and a whole-pixel first line puts the collapsed chevron on the same pixel grid as the close mark, so the two states can be compared.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-banner/src/styles/_usa-banner.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-banner-2: Banner expanded header

- **Component:** banner
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/banner/_wrapper.scss
- **USWDS does:** Adds `usa-banner__header--expanded` to the header with its script, which leaves room for the close mark and hides the action below the tablet breakpoint.
- **PathAble changes:** The same rules apply while the button has `aria-expanded="true"`; there is no modifier class.
- **Reason:** The package ships no JavaScript, and the state is held by the button alone, so the close mark does not cover the header text.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-banner/src/styles/_usa-banner.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-banner-3: Banner focus ring and button font

- **Component:** banner
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/banner/_wrapper.scss
- **USWDS does:** Relies on its global focus outline, in the theme focus colour, and on its base button font.
- **PathAble changes:** The focused button has a 2px Tech Teal ring (`Highlight` in forced colours), inside the header below the tablet breakpoint, where the close mark's square is set in by 2px so it does not cover it, and inherits the banner font.
- **Reason:** The global styles are not shipped, and the theme focus colour, Bright Blue Brooks, is below 3:1 on the banner background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-banner/src/styles/_usa-banner.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-banner-4: Banner state marks in the brand palette and forced colours

- **Component:** banner
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/banner/_wrapper.scss
- **USWDS does:** Draws the close mark below the tablet breakpoint as a mask in the `blue-60v` system colour with no forced colours rule, and in forced colours lets the chevron's hover colour win over `ButtonText`.
- **PathAble changes:** The close mark is Tech Teal, and every chevron and close mark is `ButtonText` in forced colours, at rest and on hover.
- **Reason:** The marks disappear in forced colours, and the system blue is not in the PathAble palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-banner/src/styles/_usa-banner.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-banner-5: Banner header text above the button

- **Component:** banner
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/banner/_wrapper.scss
- **USWDS does:** Below the tablet breakpoint, positions the button over the whole header, so it covers the header text.
- **PathAble changes:** Below the tablet breakpoint the header text group is painted above the button and takes no pointer events, so a press on the text still reaches the button.
- **Reason:** With the text under the button, the background of the text cannot be determined, so the accessibility check cannot confirm its contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-banner/src/styles/_usa-banner.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
