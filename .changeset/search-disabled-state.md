---
'@pathableai/styles': patch
---

The `pathable-search` component page now says search has no disabled state of
its own. `aria-disabled="true"` does not stop the search being submitted, so
the application stops it itself. A disabled or `aria-disabled` field or button
is shown by colour alone, as the text-input and button pages describe, so the
application says in nearby visible text why the search is unavailable.
