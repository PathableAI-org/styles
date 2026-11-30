---
'@pathableai/styles': patch
---

`pathable-prose` and `pathable-intro` now set the theme text colour, instead of
leaving their text in the browser's default black. Anything drawn in the text
colour inside a prose block follows it too, such as the item dividers of a
`pathable-collection`. Inside alerts, site alerts, dark backgrounds, cards,
summary boxes, footer sections, the coloured `bg-*` utilities and the
`text-<colour>` utilities they keep the container's text colour, as
`pathable-paragraph` does, and an element that is both `pathable-dark-background`
and `pathable-prose` or `pathable-intro` keeps the dark background's white.
