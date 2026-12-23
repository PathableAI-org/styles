---
'@pathableai/react': minor
---

**Breaking change**: Collapses the link groups of a `pathable-footer--big` footer
on narrow screens by default.

- Below `480px`, after hydration, each group heading holds a button that shows
  and hides the group's links, and the groups start collapsed.
- Each group takes `defaultExpanded`, or `expanded` with `onExpandedChange`.

**Migration**: to keep every group expanded, as before, add
`collapsible={false}`:

```jsx
<Footer size="big" collapsible={false} {...props} />
```
