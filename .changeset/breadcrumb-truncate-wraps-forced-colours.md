---
'@pathableai/styles': minor
---

**Breaking change**: `pathable-breadcrumb--truncate` no longer keeps the trail
on one line. From 480 px a trail with it wraps onto further lines like the
default trail, instead of cutting its text off with an ellipsis, which lost
text at 200 % text and under text spacing. The separators and the back arrow
are now drawn in forced colours.

**Migration**: no markup change is needed; a truncated trail now takes as many
lines as its labels need. Where a layout depends on a one-line trail, such as a
fixed-height header, give the header room to grow or shorten the labels. The
class can be removed from markup.
