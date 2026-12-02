---
'@pathableai/react': minor
---

Adds the official `List` component: a plain bulleted or numbered list rendered with the PathAble list styles. Choose the element with `as` (`ul`, the default, or `ol`) and pass the `<li>` items as children. `marker="unstyled"` removes the markers; the component then renders `role="list"` itself and requires `aria-label` or `aria-labelledby`. `role` is not accepted. Native attributes and `ref` pass through. It renders as a server component without client JavaScript and imports its own CSS. This replaces the legacy `List` component and its `presentation` and `items` props: use `as` and `marker` and write the `<li>` items as children.
