---
'@pathableai/react': minor
---

Adds the `Prose` component: a container that styles the plain headings, paragraphs, lists and tables inside it, rendered with the PathAble prose styles. Choose the element with `as` (`article`, `section` or `div`, the default). Native attributes and `ref` pass through. An introduction paragraph can carry `pathable-intro`, and `Prose` imports the CSS for it. It renders as a server component without client JavaScript and imports its own CSS. The generated React entry point (`SKILL.md`) now lists each component page as a link without its summary, so it stays under 8 KiB.
