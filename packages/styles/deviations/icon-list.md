# USWDS deviations: icon-list

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-062: Icon list content wraps long words

- **Component:** icon-list
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-icon-list.scss
- **USWDS does:** Leaves the content block of an icon list item, a flex item, at its default minimum width, so it cannot shrink below its longest word.
- **PathAble changes:** The content block takes `min-width: 0` and `overflow-wrap: anywhere`, so it shrinks and breaks a word too long for it.
- **Reason:** At enlarged text on a narrow viewport, USWDS's content block would not shrink below its longest word and the page would scroll sideways. `anywhere`, unlike `break-word`, also lowers the minimum content width.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-icon-list/src/styles/_usa-icon-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-063: Icon list title weight

- **Component:** icon-list
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-icon-list.scss
- **USWDS does:** Leaves the title heading at the browser's default heading weight, bold.
- **PathAble changes:** The title takes the PathAble regular weight (400).
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the icon list title weight: they set only its font family. The weight decides what text-contrast measures: a title between 18.66px and 24px is large text when bold and needs 3:1, but normal text at weight 400 and needs 4.5:1. It is not a fix for a measured contrast failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-icon-list/src/styles/_usa-icon-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
