---
'@pathableai/styles': patch
---

The `pathable-search` component page now says search has no disabled state of
its own. Neither `aria-disabled="true"` nor disabling only the field stops the
search being submitted, so the application disables the button or stops the
submission itself. A disabled or `aria-disabled` field or button is shown by
colour alone, as the text-input and button pages describe, so the application
says in nearby visible text why the search is unavailable.
