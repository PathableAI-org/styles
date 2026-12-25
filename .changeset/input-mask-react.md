---
'@pathableai/react': minor
---

Adds `InputMask`, a text field for a value of a fixed format, given by `mask` and
an optional `charset`. It holds its own value (`defaultValue`) or takes `value`
and `onValueChange`. Once hydrated, it inserts the separators as the user types,
drops characters the format does not allow and shows the rest of the format.
