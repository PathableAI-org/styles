---
'@pathableai/styles': patch
---

`pathable-breadcrumb`: `pathable-breadcrumb--truncate` no longer truncates.
From 480 px a trail with it now wraps onto further lines like the default
trail, instead of staying on one line and cutting its text off with an
ellipsis, which lost text at 200 % text and under text spacing. The class is
kept so existing markup keeps working; leave it off new markup. The separators
and the back arrow are now drawn in forced colours.
