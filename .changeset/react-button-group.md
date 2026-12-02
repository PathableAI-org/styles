---
'@pathableai/react': minor
---

Adds the official `ButtonGroup` component: a `<ul>` with the PathAble button group styles that wraps each child in its own `<li>` item, so each child is one item and a fragment counts as one. Choose `variant="segmented"` to join the buttons into one strip. `className` and other `<ul>` attributes such as `aria-label` pass through, and `ref` points to the `<ul>`. The legacy `ButtonGroup`, a `<div>`, is gone: it no longer renders a `<div>` and no longer accepts `<div>` attributes. ButtonGroup renders as a server component without client JavaScript and imports its own CSS. The current state of a segmented group stays with you: pass `aria-pressed` and the filled or outline `variant` on each `Button`. The generated React Button page now points to `ButtonGroup` for laying several buttons out.
