---
'@pathableai/styles': patch
---

The `pathable-search` component page now says search has no disabled state of
its own.

- `aria-disabled="true"` on the field or the button does not stop the search
  being submitted, and neither does `disabled` on the field alone, so the
  application disables the button or stops the submission itself.
- A disabled or `aria-disabled` field or button is shown by colour alone, so
  the application says in nearby visible text why the search is unavailable.
