# USWDS deviations: header

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-131: Header megamenu columns

- **Component:** header
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Lays the megamenu columns out with its `grid-row` and `grid-gap` classes.
- **PathAble changes:** The columns are a flex row from the desktop breakpoint and stack below it.
- **Reason:** The internal header file ships no layout grid classes.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-megamenu.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-132: Header mobile menu state

- **Component:** header
- **Claim family:** keyboard
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Opens the drawer and overlay when its script adds `.is-visible`, sliding the drawer in.
- **PathAble changes:** The drawer and overlay show while the menu button has `aria-expanded="true"`, without the slide, and the bar under them is hidden.
- **Reason:** The package ships no JavaScript, and a focusable logo or button covered by the overlay cannot be seen.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-133: Header at large text on narrow screens

- **Component:** header
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Sizes the drawer, the bar and the menu button with fixed rem widths and heights.
- **PathAble changes:** The drawer is at most as wide as the screen, the bar and menu button grow with their text, and long words break.
- **Reason:** At 200% text on a narrow screen the drawer is wider than the screen and text is clipped.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-134: Header focus ring and button font

- **Component:** header
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Draws a 0.25rem ring with no offset on focused buttons and primary links, leaves other links to its global focus outline, and relies on its base button font.
- **PathAble changes:** Header links and buttons take a 2px PathAble focus ring (`Highlight` in forced colours), inset in the submenu and primary items (outside the link in the desktop megamenu), buttons inherit the header font, and the menu button sits 0.5rem in from the end of the bar.
- **Reason:** The global styles are not shipped, so other links would draw the browser default ring, and a ring with no offset lies on a row divider or under the megamenu panel. Flush with the edge of the screen, the menu button's ring is cut off.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-135: Header secondary link colour

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Colours secondary links with the theme `base` colour.
- **PathAble changes:** Secondary links take `base-dark`.
- **Reason:** The PathAble theme's `base` colour is a pale grey that fails 4.5:1 on white.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-136: Header close icon

- **Component:** header
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Draws the close button icon as an image, replaced in forced colours by a masked `::before`.
- **PathAble changes:** The button holds the PathAble icon, which follows the text colour, and no `::before` icon is added.
- **Reason:** Both icons would be drawn in forced colours.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-137: Header drawer edge in forced colours

- **Component:** header
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Sets the drawer apart from the overlay by background colour only.
- **PathAble changes:** In forced colours the drawer has a 2px `CanvasText` outline just inside its box.
- **Reason:** Forced colours replace both backgrounds, so the drawer has no visible edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-138: Header logo size

- **Component:** header
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Makes the logo smaller below the desktop breakpoint, whose width is in `em`.
- **PathAble changes:** The logo keeps its desktop size at every width.
- **Reason:** Doubled text crosses the breakpoint, so the logo grows far less than the text does.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-139: Header navigation lists

- **Component:** header
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Relies on its normalize and list mixins for the navigation lists.
- **PathAble changes:** The primary, submenu and submenu lists have no markers, block margins or start padding.
- **Reason:** The normalize is not shipped, so bullets are drawn.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-140: Header close button inset

- **Component:** header
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Pulls the close button to the drawer edge with negative margins.
- **PathAble changes:** The button sits inside the drawer's padding.
- **Reason:** The focus ring is cut off by the scrolling edge of the drawer.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-nav/src/styles/_usa-nav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-141: Header megamenu side fill

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Fills the area beside the megamenu panel with two positioned pseudo-elements.
- **PathAble changes:** A box shadow spread and clipped to the panel height draws the fill, and the pseudo-elements are not drawn.
- **Reason:** With the pseudo-elements a contrast checker cannot determine the colour behind the links, so their contrast goes unchecked.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-megamenu.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-142: Header search float in the secondary navigation

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Floats the search form at desktop widths, also where it is a flex item.
- **PathAble changes:** The form in the secondary navigation does not float; the layout is unchanged.
- **Reason:** With the float a contrast checker places the bar above the field and cannot determine its contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-143: Header is a light surface

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Leaves the header without a background or text colour of its own.
- **PathAble changes:** The header is white with the PathAble text colour, and resets the dark background's text, link and focus ring properties.
- **Reason:** Inside `pathable-dark-background` the header's dark text would sit on the dark container.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-header-1: Header hover bar

- **Component:** header
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/header/_wrapper.scss
- **USWDS does:** Draws the hover bar of the desktop primary links and buttons as a positioned pseudo-element with a background colour.
- **PathAble changes:** The pseudo-element has no height or background, and its bottom border draws the bar; it looks the same.
- **Reason:** With the pseudo-element's background a contrast checker cannot determine the colour behind a hovered item's text, so its contrast goes unchecked.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-header/src/styles/_usa-header.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
