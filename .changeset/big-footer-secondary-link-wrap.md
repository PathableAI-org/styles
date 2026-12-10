---
'@pathableai/styles': patch
---

Big footer group links (`.pathable-footer__secondary-link a`) now break a word
too long for their column inside the column. At 200% text, from the desktop
width up, a long word such as "Accessibility" no longer runs across the gutter
over the next column's links; at large text sizes it may break mid-word
instead.
