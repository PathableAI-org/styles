---
'@pathableai/react': minor
---

Adds the `IconList` component: a list whose items each start with a hidden icon beside text, rendered as a `<ul role="list">` with the PathAble icon list styles. Pass `aria-label`, which is required, and `items` of `{ icon, content, title? }`. Pass `size="size-lg"` for the large size. When any item has a title, pass `headingLevel` (`2` to `6`) for the level that fits the page outline. It renders as a server component without client JavaScript and imports its own CSS.
