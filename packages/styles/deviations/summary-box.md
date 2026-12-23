# USWDS deviations: summary box

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-097: Summary box wraps a long word

- **Component:** summary box
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Sets no `overflow-wrap` on the box, so a word wider than the box runs past its border.
- **PathAble changes:** The box has `overflow-wrap: break-word`.
- **Reason:** An accessibility defect: at 200 % text on a 375 px viewport, a word wider than the box runs past its border and is cut off from the box it belongs to (WCAG 1.4.4, 1.4.10).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-098: Summary box link focus ring

- **Component:** summary box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Gives `usa-summary-box__link` the default USWDS focus ring, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The link uses the PathAble focus-state mixin, and the box sets the shared focus-ring colour to PathAble Blue (#00365c), which also stops a ring inherited from an enclosing background reaching the box.
- **Reason:** An accessibility defect: Bright Blue Brooks is 2.73:1 on the box background (#edf5fd), under the 3:1 a focus indicator needs; PathAble Blue is about 11:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-099: Summary box text edge margins

- **Component:** summary box
- **Claim family:** text-spacing
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-summary-box.scss
- **USWDS does:** Removes only the bottom margin of a `usa-list` that is the last child of the text, and the text's own vertical margins.
- **PathAble changes:** The first child of the text has no top margin and its last child no bottom margin, whatever the element, so a paragraph adds no space above or below.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page's text-margins guarantee makes the box's 24 px padding the only space round the text, whatever element starts or ends it. It is a layout choice, not an accessibility fix; it is filed under text-spacing, the family nearest to the text's vertical spacing, only because the register requires a claim family.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-summary-box/src/styles/_usa-summary-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
