---
'@pathableai/react': minor
---

Adds the `Link` component: a text link that renders an `<a>` with the PathAble link styles. Pass `destination="external"` for a link to another website, and `background="alt"` with it for an external link on a dark background; the types refuse `background="alt"` without `destination="external"`. Native anchor attributes such as `href`, `target` and `rel` pass through, and Link generates no text, because the stylesheet draws the external icon and its hidden label. It renders as a server component without client JavaScript and imports its own CSS, including the dark-background CSS its on-dark-background example needs.
