---
'@pathableai/styles': minor
---

Adds a component page for `pathable-range`, the native `<input type="range">`
slider, which now has a rounded track, a round thumb, the shared PathAble focus
ring, disabled and `aria-disabled` states and forced-colours support.

- Put the class on the input and name it with a `pathable-label`. Inside a
  `pathable-form` the slider fills the form like the other controls.
- The package ships no JavaScript, so build the value readout yourself, and add
  `aria-valuetext` where the number alone is not meaningful.
