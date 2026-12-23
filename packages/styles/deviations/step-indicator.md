# USWDS deviations: step-indicator

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-100: Step indicator bars in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws each segment's bar as a background colour, upcoming, complete and current alike, and leaves it to the forced colour palette, which replaces every background with Canvas, so the bars disappear.
- **PathAble changes:** In forced colours each bar is a top border as thick as USWDS's bar height, from the same settings (0.5rem at the current ones), so it fills the same box (`box-sizing: border-box`): a dashed CanvasText border for an upcoming step, a solid CanvasText border for a complete step and a double Highlight border for the current step. There is no `forced-color-adjust: none`.
- **Reason:** The bars show where the person is in the process, so they must stay drawn and the three states must look different from one another in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-101: Step indicator counter circles in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws each segment circle as a background colour with a box-shadow ring, upcoming, complete and current alike, and leaves it to the forced colour palette, which replaces the background with Canvas and drops the shadow, so only the number remains.
- **PathAble changes:** In forced colours, with the counters or counters-sm modifier, each circle keeps its size and takes an outline drawn inside it, so the number does not move: a thin CanvasText ring for an upcoming step, a thicker CanvasText ring for a complete step and the thickest Highlight ring for the current step (0.125rem, 0.25rem and 0.375rem, or 0.0625rem, 0.125rem and 0.1875rem with counters-sm). There is no `forced-color-adjust: none`.
- **Reason:** The circles show each step's state, so each must stay a drawn circle and the three states must look different from one another in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-102: Step indicator heading counter in forced colours

- **Component:** step-indicator
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Draws the circle around the current step's number in the heading as a background colour, which the forced colour palette replaces with Canvas, so the circle disappears.
- **PathAble changes:** In forced colours the circle takes a 0.125rem Highlight outline drawn inside it, so its size and the number's place do not change. There is no `forced-color-adjust: none`.
- **Reason:** The page guarantees the heading number as a circle, so it must stay drawn in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-103: Step indicator counters box sizing

- **Component:** step-indicator
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Designs the heading number and the segment circles for border-box and gets it from a global reset the package does not emit, and its border-box mixins do not cover them, so their padding is added to the 2.5rem (or 1.5rem) circle size.
- **PathAble changes:** The heading number and each segment circle are `box-sizing: border-box`, so the padding sits inside the circle and the number stays centred.
- **Reason:** The step indicator guarantees circles of 2.5rem and 1.5rem across, which the padding would otherwise enlarge, and the circle on a bar is positioned for its stated size.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-104: Step indicator segment grid

- **Component:** step-indicator
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Positions each segment's bar and counter circle absolutely over a segment whose label is in normal flow, and lets a long label widen its segment.
- **PathAble changes:** A segment is a grid with one `minmax(0, 1fr)` column, and its bar, circle and label share one cell, the bar and circle `position: relative` with USWDS's top and left offsets and the label in the same cell. At the default text size the bars, circles and labels render where USWDS draws them.
- **Reason:** axe reports the colour contrast of the label as incomplete when an absolutely positioned pseudo-element with a background sits on an ancestor, and the fixture check fails on incomplete results. The single column also keeps segments equal under enlarged text instead of overflowing the row (WCAG 1.4.4).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-105: Step indicator centred bars use margins

- **Component:** step-indicator
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-step-indicator.scss
- **USWDS does:** Starts the centred first bar at `left: 50%` and ends the last at `right: 50%` of an absolutely positioned bar, and with no labels leaves the first and last bars the full width of their segments.
- **PathAble changes:** With the center modifier and a counters modifier, from 40em, the first bar takes `left: 0` and a 50% left margin and the last bar a 50% right margin, which a relatively positioned bar honours. With the center and no-labels modifiers the margins are 0.
- **Reason:** The bars are relatively positioned in the segment grid of DEV-104, where `right` has no effect and `left` only shifts the bar, so margins give the same centred bar.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-step-indicator/src/styles/_usa-step-indicator.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
