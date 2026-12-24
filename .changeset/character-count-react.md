---
'@pathableai/react': minor
---

Adds `CharacterCount`, a text field with a `maxLength` limit that says how many
characters are left. It holds its own value (`defaultValue`) or takes `value`
and `onValueChange`. Once hydrated, it lets the user type past the limit, then
marks the field invalid and says how far over the limit the value is.
