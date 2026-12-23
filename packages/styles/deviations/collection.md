# USWDS deviations: collection

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-044: Collection heading typeface

- **Component:** collection
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Sets the collection heading in the font of the collection header typeset.
- **PathAble changes:** The heading takes the PathAble heading typeface, Fredoka, at normal weight (400).
- **Reason:** The approved brand heading typeface ships only Regular, and USWDS settings cannot set this heading's family and weight alone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-045: Collection body wraps long words

- **Component:** collection
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Leaves the body a flex item that does not shrink below its longest word and breaks text only at spaces.
- **PathAble changes:** The body takes `min-width: 0` and `overflow-wrap: anywhere`, which the heading, the description and the meta items, including an inline-block tag, inherit.
- **Reason:** At 200% text on a 375px screen a long word pushed the page sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-046: Collection tag meta item

- **Component:** collection
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-collection.scss
- **USWDS does:** Draws `.usa-collection__meta-item.usa-tag` as ink on base-lighter.
- **PathAble changes:** A meta item with `pathable-tag` is drawn as a PathAble tag, which supplies colour, padding, type and radius, with the tag's trailing margin and inline-block display.
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: the Collection and Tag pages draw it as a PathAble tag.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-collection/src/styles/_usa-collection.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
