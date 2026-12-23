---
'@pathableai/react': minor
---

Breaking: the link groups of a `Footer` with `size="big"` now collapse on narrow screens by default. Below 480 px, after hydration, each group heading holds a button that shows and hides the group's links, and the groups start collapsed. Each group takes `defaultExpanded`, or `expanded` with `onExpandedChange`.

Migration: to keep every group expanded, as before, add `collapsible={false}`:

```jsx
<Footer size="big" collapsible={false} {...props} />
```
