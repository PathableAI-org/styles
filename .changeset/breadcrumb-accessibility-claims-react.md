---
'@pathableai/react': minor
---

**Breaking change**: Breadcrumb `overflow="truncate"` no longer keeps the trail
on one line. From 480 px the trail wraps onto further lines like the default
trail, instead of cutting its text off with an ellipsis. The generated guidance
and TSDoc say so.

**Migration**: no code change is needed; a truncated trail now takes as many
lines as its labels need. Where a layout depends on a one-line trail, such as a
fixed-height header, give the header room to grow or shorten the labels. The
`overflow="truncate"` prop can be removed.
