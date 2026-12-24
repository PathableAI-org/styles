# USWDS deviations: in-page-navigation

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-in-page-navigation-1: In-page navigation current link

- **Component:** in-page-navigation
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/in-page-navigation/_wrapper.scss
- **USWDS does:** Marks the current link with `usa-current`, which its script sets and no assistive technology reads.
- **PathAble changes:** The same colour, weight and bar apply to the link that has `aria-current`; there is no current class.
- **Reason:** The package ships no JavaScript, and the current link is exposed to assistive technology by the attribute alone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-in-page-navigation/src/styles/_usa-in-page-navigation.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-in-page-navigation-2: In-page navigation current bar in forced colours

- **Component:** in-page-navigation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/in-page-navigation/_wrapper.scss
- **USWDS does:** Draws the current link's bar with a background colour, which forced colours replace with Canvas, so the bar is not drawn.
- **PathAble changes:** The bar is a 0.25rem solid left border on a zero-width box, at the same place.
- **Reason:** The current link must be marked by more than colour in forced colours too.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-in-page-navigation/src/styles/_usa-in-page-navigation.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-in-page-navigation-3: In-page navigation focus ring

- **Component:** in-page-navigation
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/in-page-navigation/_wrapper.scss
- **USWDS does:** Relies on its global focus outline.
- **PathAble changes:** A focused link draws the standard focus outline itself, in the surface ring colour (Bright Blue Brooks on the navigation's own white background, which resets a ring colour set around it; `Highlight` in forced colours).
- **Reason:** The global styles are not shipped, so the link would have only the browser's own outline, which is not guaranteed to reach 3:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-in-page-navigation/src/styles/_usa-in-page-navigation.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-in-page-navigation-4: In-page navigation subsection links one level in

- **Component:** in-page-navigation
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/in-page-navigation/_wrapper.scss
- **USWDS does:** Indents no subsection link; only the weight of a section link differs.
- **PathAble changes:** A link whose item is not `__item--primary` has a 2rem start padding.
- **Reason:** The relationship between a section and its subsections must show in the layout, not by text weight alone (WCAG 1.3.1).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-in-page-navigation/src/styles/_usa-in-page-navigation.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-in-page-navigation-5: In-page navigation columns reflow

- **Component:** in-page-navigation
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/in-page-navigation/_wrapper.scss
- **USWDS does:** Sizes the page's `main` element beside the navigation at full width, and lets neither column shrink below its content.
- **PathAble changes:** The content column is the `__content` element, which takes the remaining width and may shrink; the navigation may shrink too and breaks long words. The navigation keeps its USWDS maximum width, further capped at 33% of the row (its padding is outside both limits).
- **Reason:** The component holds the content itself, and a long word must not push the page sideways. The USWDS width is in rem, so with text at 200% on a tablet viewport it would leave the content too narrow to read.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-in-page-navigation/src/styles/_usa-in-page-navigation.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
