---
'@pathableai/react': minor
---

Adds the `ProcessList` component: a numbered sequence of steps joined by a vertical line, rendered as an `<ol>`. Pass `items` (at least one, top step first, each with a `heading` and an optional `description`) and `headingLevel` (`2` to `6`, or `'p'` for a title that is not a heading), chosen for the page outline. The stylesheet draws the numbers, so do not add them to the headings. Per-item `className` and `headingClassName` take utilities such as type size and spacing. Other `<ol>` attributes pass through, except `start`, `reversed` and `type`, which the numbering ignores, and `className` is merged after the component classes. It renders as a server component without client JavaScript and imports its own CSS.
