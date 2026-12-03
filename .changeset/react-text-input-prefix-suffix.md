---
'@pathableai/react': minor
---

`TextInput` accepts a `prefix` or a `suffix`, which renders the Input prefix and suffix component. Pass an icon, such as `<Icon name="phone" />`, or short text, such as `$` or `hrs.`; the types accept one or the other, not both, and refuse both on a `multiline` field. With a prefix or suffix, `TextInput` puts the input in a `<div class="pathable-input-group">`, renders the affix in a `pathable-input-prefix` or `pathable-input-suffix` with `aria-hidden="true"`, and puts the `width` and `state` modifiers on the group instead of the input. The error state then has no `pathable-form-group--error` wrapper and no `pathable-label--error` label, as on the component page; the error message, `aria-invalid` and `aria-describedby` are unchanged. A `TextInput` without a prefix or suffix renders exactly as before. The native `prefix` attribute is no longer a prop of `TextInput`.
