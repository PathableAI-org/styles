---
'@pathableai/styles': patch
---

`pathable-range` now draws the shared PathAble focus ring, and inside a
`pathable-form` it fills the form like the other controls instead of stopping
at 480px. A component page now documents it.

- The package ships no JavaScript, so build the value readout yourself, and add
  `aria-valuetext` where the number alone is not meaningful.
