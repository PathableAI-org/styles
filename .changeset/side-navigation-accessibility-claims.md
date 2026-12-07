---
'@pathableai/styles': patch
---

The `pathable-sidenav` link focus ring is now the PathAble ink colour (still
2 px, solid, no offset; a surface's `--pathable-surface-focus-ring` still
wins) so it stays visible against the item dividers it crosses. In forced
colours the ring is `SelectedItem` instead of `Highlight`, because the item
dividers there are `CanvasText` and `Highlight` can be too close to it.
`pathable-sidenav` also draws the current-page bar as a border, so forced
colours keep it in a system colour and the current page is still marked there.
The installed side navigation page gains its Accessibility section, and The
consumer owns says that the claims hold on the white page surface the examples
use and that the contrast of any other surrounding surface is the
application's to check.
