---
'@pathableai/react': patch
---

Breadcrumb `overflow="truncate"` no longer truncates: the trail wraps like the
default trail, and the generated guidance and TSDoc say so. The prop value is
kept so existing code keeps working.
