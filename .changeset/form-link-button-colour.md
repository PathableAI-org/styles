---
'@pathableai/styles': patch
---

A link styled as a button (`<a class="pathable-button">`) inside `pathable-form` now keeps the button's text colour and has no underline, as it does outside a form. Before, it took the form's link colour and underline, which had too little contrast on the button's fill (about 1.6:1 on the default button).

A button group (`pathable-button-group`) inside `pathable-form` now has the same space above it as a lone button, so its buttons no longer touch the field above.
