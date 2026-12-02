---
'@pathableai/react': minor
---

Adds the `Collection` component: a list of items, each with an optional thumbnail or calendar date, a heading, a description and named lists of details, rendered as a `<ul role="list">` with the PathAble collection styles. Pass `items`, `headingLevel` (`2` to `6`, required) and a name with `aria-label` or `aria-labelledby`. Each item takes `heading`, an optional `description`, `meta` lists of `{ label, items }` (set `tag` on an item to draw it as a tag), and either a `thumbnail` or a `date`. A thumbnail takes no `height`. Pass `density="condensed"` for the condensed modifier. It renders as a server component without client JavaScript and imports its own CSS.
