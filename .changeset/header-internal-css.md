---
'@pathableai/styles': patch
---

A new internal file, `dist/internal/header.css`, holds the styles of a site
header: basic and extended layouts, a megamenu and a mobile menu drawer. It is
not part of `styles.css`, `components.css` or any entry point, and consumers
should not use it.
