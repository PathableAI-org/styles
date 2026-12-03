---
'@pathableai/react': minor
---

Adds the official `Form` component. It renders `<form class="pathable-form">`, passes native form attributes and `ref` to the form and adds `className` after the component class. Set `requiredNote` to render the note "Required fields are marked with an asterisk (\*)." as the form's first child. `Form` renders as a server component without client JavaScript and imports its own CSS. `TextInput` now adds the visible required marker, an `<abbr title="required">*</abbr>`, to the end of its label when you set the native `required` attribute, for single-line and multiline fields. `RadioGroup` accepts `required` and adds the same visible marker to the end of its legend; `required` is not passed to the fieldset.
