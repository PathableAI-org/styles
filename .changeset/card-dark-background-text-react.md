---
'@pathableai/react': patch
---

`Card` now imports the dark background stylesheet, so a card group inside a
`pathable-dark-background` container is styled without a separate import.
Paragraphs and spans in the card that have no `pathable-` class keep the
card's colour there.
