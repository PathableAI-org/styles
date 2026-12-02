---
'@pathableai/react': patch
---

`TextInput` now refuses the attributes it owns. Passing `aria-describedby` or `aria-invalid` is a type error, and `TextInput` drops any value passed from plain JavaScript or spread props, so it always sets them itself from `hint` and `error`.
