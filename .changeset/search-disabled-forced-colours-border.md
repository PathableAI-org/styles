---
'@pathableai/styles': patch
---

A disabled or `aria-disabled` search field in `pathable-search` now draws the
same 2 px `GrayText` border on all four sides in forced colours, instead of a
1 px right edge. Rendering outside forced colours is unchanged.

When the search field is disabled or `aria-disabled`, its right edge now has a
white strip, as wide as the focused submit button's focus ring offset plus
twice its width, while the button has focus. The ring has white on both sides
and meets 3:1 instead of lying on the field's grey fill. The field keeps its
own borders and the ring itself is unchanged.
