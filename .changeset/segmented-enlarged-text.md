---
'@pathableai/styles': patch
---

The button group page (`pathable-button-group`) now says that a segmented strip (`pathable-button-group--segmented`) can be wider than a phone screen at enlarged text, such as 200 % text at 375 px, because its buttons shrink no narrower than their longest word and the strip never wraps. Keep segmented labels to one or two short words. The CSS is unchanged.
