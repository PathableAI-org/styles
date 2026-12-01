---
'@pathableai/react': minor
---

Adds the `SideNavigation` component: a vertical list of links to the pages of a section, rendered as a `<nav>` around nested lists. Pass `aria-label` and `items` (at least one, each with an `href` and a `label`, and optional nested `items` up to three levels). Set `current` on the link of the page the person is on: it gets `pathable-current` and `aria-current="page"`, and the links of its parent sections get `pathable-current` too, so you do not repeat the class along the path. Other `<nav>` attributes pass through, and `className` is merged on the `<nav>`. It renders as a server component without client JavaScript and imports its own CSS.
