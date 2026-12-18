---
'@pathableai/react': minor
---

Adds the `Accordion` and `AccordionItem` exports, a list of sections whose
headings show and hide their panels.

- The accordion holds its own state with `defaultExpanded`, or you hold it with
  `expanded` and `onExpandedChange`. `multiple` lets several sections stay
  open.
- The installed guidance now describes the accordion.
- `@pathableai/styles` is now an exact dependency, so the accordion's styles
  match the installed version.
