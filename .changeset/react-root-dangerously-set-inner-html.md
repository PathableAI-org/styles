---
'@pathableai/react': patch
---

`IconList`, `ProcessList` and `StepIndicator` now refuse
`dangerouslySetInnerHTML` in their types and ignore it at runtime, instead of
accepting it and throwing when they render.
