---
'@pathableai/react': minor
---

Adds the `Table` component: a data table that renders a `<table>` with the PathAble table styles. Put the caption, header, body, rows and cells inside as children. The `border`, `density`, `rows`, `layout` and `header` props set one value from each axis of the component page, and `scrollable` wraps the table in the focusable scrolling container. Other `<table>` attributes and `className` go to the `<table>`, and `className` is merged after the component classes. It renders as a server component without client JavaScript and imports its own CSS.
