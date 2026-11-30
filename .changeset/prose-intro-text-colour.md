---
'@pathableai/styles': patch
---

`pathable-prose` and `pathable-intro` now set the theme text colour, instead of
leaving their text in the browser's default black. Inside alerts, site alerts,
dark backgrounds, cards, summary boxes, footer sections, the coloured `bg-*`
utilities and the `text-<colour>` utilities they keep the container's text
colour, as `pathable-paragraph` does.
