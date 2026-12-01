---
'@pathableai/react': minor
---

Adds the `Breadcrumb` component: a secondary navigation trail that renders a `<nav>` with an ordered list of links ending in the current page. Pass `aria-label`, `links` (at least one, top of the site first) and `current`; the current page is marked with `aria-current="page"` and is never a link. Set `overflow="truncate"` to keep the trail on one line. Other nav attributes pass through, and `className` is merged after the component classes. It renders as a server component without client JavaScript and imports its own CSS.
