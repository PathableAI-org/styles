---
name: Character count
slug: character-count
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field with a character limit that says how many characters are left.
react:
  export: CharacterCount
  props:
    - name: label
      description: The visible text of the field's label.
    - name: hint
      description: Text under the label that helps the reader answer.
    - name: id
      description: The field's `id`, unique on the page.
    - name: name
      description: The name the value is sent with in a form.
    - name: maxLength
      description: The character limit. Required.
    - name: defaultValue
      description: The value at first, when the field holds its own state. Not with `value`.
    - name: value
      description: The value now, when your application holds the state. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the new value each time it changes.
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - counting
    - over-limit
accessibility:
  regions:
    - id: label
      fixture: counting
      selector: '#character-count-counting-name-label'
    - id: over-limit-label
      fixture: over-limit
      selector: '#character-count-over-limit-name-label'
  families:
    name-role-state:
      cases: [default, counting, over-limit]
    keyboard:
      cases: [default, counting, over-limit]
    target-size:
      cases: [default, counting, over-limit]
    reflow:
      cases: [default, counting, over-limit]
    text-resize:
      cases: [default, counting, over-limit]
    text-spacing:
      cases: [default, counting, over-limit]
    text-contrast:
      cases: [default, counting, over-limit]
    focus-visible:
      cases: [default, counting, over-limit]
    forced-colours:
      cases: [default, counting, over-limit]
    non-text-contrast:
      cases: [default, counting, over-limit]
    colour-alone:
      cases: [counting, over-limit]
      cues:
        counting: A count in words and a label in regular weight, with no error bar or border.
        over-limit: A count in words that says how far over the limit the value is, a bold label and a thicker bar and border.
      distinct:
        - [label, over-limit-label]
    reduced-motion:
      cases: [default, counting, over-limit]
---

# Character count

A text field with a character limit that says how many characters are left. Use
it through the `@pathableai/react` `CharacterCount`: the package ships the
styles with the component, so no consumer applies its classes. The behaviour
specification `character-count.feature` states how the count, the error and the
status message follow what the user types.

## When to use

- A short answer that must fit a known limit, where the reader is helped by
  seeing how much room is left.

## Guarantees

As the server renders it, and without JavaScript, the browser holds the field to
its limit and a message under the field states the limit.

After the page hydrates, the field reaches two states that only the client part
produces:

- `counting`: the browser's limit is lifted, the limit message is kept for
  screen readers only, and a visible count and a status region say how many
  characters are allowed or left. The visible count follows each keystroke;
  the status region follows once 1.2 seconds pass without a change.
- `over-limit`: the value is longer than the limit. Nothing is cut off; the
  group, label and field show an error, the field is marked invalid and the
  count says how far over the limit the value is.

The component also keeps the following, beside the specified behaviour:

- It owns the value, from `defaultValue` when uncontrolled, or reports each
  change through `onValueChange` and shows `value` when controlled.
- An uncontrolled field's count follows a reset of its form.
- Text typed before the page hydrates is counted once it hydrates.
- It generates `aria-invalid`, `aria-describedby`, the status region's `role`,
  `aria-live` and `aria-labelledby`, and the IDs derived from the field's `id`,
  and drops any of those attributes passed to it.
- Client code is only in the internal part of `CharacterCount` that renders the
  field, the messages and the status region, because they all change with the
  value.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label, hint and limit, and saying in text what the value is for.
- What happens when a form is submitted while the value is too long, and
  checking the length again on the server.
- The `id` of the field, unique on the page.
