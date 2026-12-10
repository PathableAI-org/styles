---
'@pathableai/styles': patch
---

Text components in a card inside `pathable-dark-background` keep their own
colours on the card's white container instead of turning white. A
`pathable-hint` stays muted, `pathable-error-message` and
`pathable-hint--required` stay in the error colour, and the collection
description and calendar day, the checkbox and radio label descriptions and
the process list heading take the card's text colour.
