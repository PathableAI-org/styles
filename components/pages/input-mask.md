---
name: Input mask
slug: input-mask
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field for a value of a fixed format that inserts the separators as the user types.
react:
  export: InputMask
  props:
    - name: label
      description: The visible text of the field's label.
    - name: hint
      description: Text under the label that helps the reader answer. Say the format in words or by example here.
    - name: id
      description: The field's `id`, unique on the page.
    - name: name
      description: The name the value is sent with in a form.
    - name: mask
      description: The format as it is shown, such as `___-___-____`. Required. Its length is the value's limit.
    - name: charset
      description: What each position takes, the same length as `mask`. `A` is a letter; `_`, `#`, `d`, `m`, `y` or `9` a digit; anything else a separator. Defaults to `mask`.
    - name: type
      description: The input type, `text` (the default) or `tel`.
    - name: defaultValue
      description: The value at first, when the field holds its own state. Not with `value`.
    - name: value
      description: The value now, when your application holds the state. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the new formatted value each time it changes.
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - masked
    - masked-partial
accessibility:
  families:
    name-role-state:
      cases: [default, alphanumeric, masked, masked-partial]
    keyboard:
      cases: [default, alphanumeric, masked, masked-partial]
    target-size:
      cases: [default, alphanumeric, masked, masked-partial]
    reflow:
      cases: [default, alphanumeric, masked, masked-partial]
    text-resize:
      cases: [default, alphanumeric, masked, masked-partial]
    text-spacing:
      cases: [default, alphanumeric, masked, masked-partial]
    text-contrast:
      cases: [default, alphanumeric, masked, masked-partial]
    focus-visible:
      cases: [default, alphanumeric, masked, masked-partial]
    forced-colours:
      cases: [default, alphanumeric, masked, masked-partial]
    non-text-contrast:
      cases: [default, alphanumeric, masked, masked-partial]
    colour-alone:
      not-applicable: The component has no state that colour shows. The drawn format is text.
    reduced-motion:
      cases: [default, alphanumeric, masked, masked-partial]
---

# Input mask

A text field for a value of a fixed format that inserts the separators as the
user types. It suits a phone number or a case number. Use it through the `@pathableai/react` `InputMask`: the package ships
the styles with the component, so no consumer applies its classes. The
behaviour specification `input-mask.feature` states how the value is formatted
as the user types.

## When to use

- A short value with one fixed format, where seeing the format helps the reader
  type it.

## Guarantees

As the server renders it, and without JavaScript, the field's placeholder shows
the format and its `pattern` describes it.

After the page hydrates, the field reaches two states that only the client part
produces:

- `masked`: the placeholder is replaced by the format drawn over the field,
  hidden from assistive technology, and the field is limited to the format's
  length.
- `masked-partial`: as the user types, separators are inserted, characters the
  format does not allow are dropped and the drawn format shows the rest of the
  format after the typed value.

The component also keeps the following, beside the specified behaviour:

- It owns the value, from `defaultValue` when uncontrolled, or reports each
  change through `onValueChange` and shows `value` when controlled. Either
  value is shown in the format.
- A caret in the middle of the value stays after the characters it followed.
- A separator that is a letter or a digit, as in the mask `+1 ___`, stays in
  place when the user types it. This differs from the U.S. Web Design System,
  which doubles it: typing a separator keeps it in place, as the
  specification's "Typed separators are kept in place, not doubled" scenario
  states for punctuation.
- Text typed before the page hydrates is formatted once it hydrates.
- An uncontrolled field follows a reset of its form.
- It generates `placeholder`, `pattern`, `maxlength`, `inputmode`,
  `aria-describedby` and the IDs derived from the field's `id`, and drops those
  attributes, and `aria-invalid`, `aria-labelledby`, `aria-hidden` and
  `hidden`, when passed to it.
- Client code is only in the internal part of `InputMask` that renders the
  field and the drawn format, because both change with the value.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label and hint, and saying the format in text: the drawn format is hidden
  from assistive technology.
- A `charset` of the same length as `mask`.
- Validating the value, including an incomplete one and letter case, in the
  form and on the server.
- The `id` of the field, unique on the page.
