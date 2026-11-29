---
'@pathableai/styles': minor
---

**Breaking change**: The compiled CSS no longer styles USWDS `usa-*` classes.
`styles.css`, `components.css` and every file in `dist/css/` now contain
only the `pathable-*` component selectors; the `usa-*` selectors that shipped
beside them are gone, and so are rules that matched only when an element
carried a `usa-*` class, such as `pathable-button` with `usa-button--hover`.
Markup that uses only `pathable-*` classes renders as before. The component
CSS is about a third smaller.

**Migration**: replace every `usa-*` class in your markup with the
`pathable-*` class the component's page names, for example `usa-button` with
`pathable-button` and `usa-card__body` with `pathable-card__body`. A `usa-*`
class that has no `pathable-*` equivalent on a component page, such as
`usa-button--hover`, is not supported; remove it.
