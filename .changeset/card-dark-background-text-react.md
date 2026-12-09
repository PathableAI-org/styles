---
'@pathableai/react': patch
---

`Card` now imports the dark background stylesheet, so a card group inside a
`pathable-dark-background` container is styled without a separate import. Text
in the card keeps the card's colour there.
