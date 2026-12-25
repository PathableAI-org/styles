---
name: Combo box
slug: combo-box
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field that filters a list of options and takes one of them.
react:
  export: ComboBox
  props:
    - name: label
      description: The visible text of the field's label and the field's accessible name. It also names the status message, as "<label> results". Required.
    - name: options
      description: The text of each option, in the order shown, each unique. Required.
    - name: id
      description: The field's `id` is `<id>-input`, and the label's, list's and options' IDs derive from `id` too.
    - name: name
      description: The name the chosen option is sent with in a form.
    - name: disabled
      description: Disables the field and its buttons.
    - name: defaultValue
      description: The option chosen at first, when the field holds its own state. Not with `value`.
    - name: value
      description: The option chosen now, when your application holds the state, or `''` for none. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the chosen option, or `''` when the choice is cleared.
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - list-open
    - selected-list-open
    - no-results
accessibility:
  states:
    - id: list-open-input
      fixture: list-open
      selector: '.pathable-combo-box__input'
    - id: list-open-toggle
      fixture: list-open
      selector: '.pathable-combo-box__toggle-list'
    - id: selected-list-open-input
      fixture: selected-list-open
      selector: '.pathable-combo-box__input'
    - id: selected-list-open-clear
      fixture: selected-list-open
      selector: '.pathable-combo-box__clear-input'
    - id: selected-list-open-toggle
      fixture: selected-list-open
      selector: '.pathable-combo-box__toggle-list'
    - id: no-results-input
      fixture: no-results
      selector: '.pathable-combo-box__input'
    - id: no-results-toggle
      fixture: no-results
      selector: '.pathable-combo-box__toggle-list'
  regions:
    - id: toggle-icon
      fixture: default
      selector: '.pathable-combo-box__toggle-list'
      inset: 8
    - id: clear-icon
      fixture: selected
      selector: '.pathable-combo-box__clear-input'
      inset: 8
    - id: plain-option
      fixture: list-open
      selector: '#combo-box-list-open-option-it-support'
    - id: highlighted-option
      fixture: selected-list-open
      selector: '#combo-box-selected-list-open-option-it-support'
  families:
    name-role-state:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    keyboard:
      cases:
        [
          default,
          selected,
          disabled,
          list-open-input,
          list-open-toggle,
          selected-list-open-input,
          selected-list-open-clear,
          selected-list-open-toggle,
          no-results-input,
          no-results-toggle,
        ]
    target-size:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    reflow:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    text-resize:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    text-spacing:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    text-contrast:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    focus-visible:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
    forced-colours:
      cases: [default, list-open, selected, selected-list-open]
      regions: [toggle-icon, clear-icon]
      distinct:
        - [plain-option, highlighted-option]
    non-text-contrast:
      cases: [default, list-open, selected, selected-list-open, no-results]
      regions: [toggle-icon, clear-icon]
    colour-alone:
      cases: [list-open, selected-list-open]
      cues:
        list-open: A ring inside the highlighted option.
        selected-list-open: A ring inside the highlighted option.
      distinct:
        - [plain-option, highlighted-option]
    reduced-motion:
      cases:
        [default, list-open, selected, selected-list-open, no-results, disabled]
---

# Combo box

A text field that filters a list of options and takes one of them. Use it
through the `@pathableai/react` `ComboBox`: the package ships the styles with
the component, so no consumer applies its classes. The behaviour specification
`combo-box.feature` states how the list opens, filters and closes, how the
arrow keys move through it and what is announced.

## When to use

- Choosing one value from a long list, where typing part of it finds it faster
  than scrolling.

## Guarantees

The field has a button that opens the list and, when a value is chosen, a button
that clears it, each 44 pixels wide and at least 44 pixels high. A closed list
is not shown. The active option is filled and ringed. A list with no match shows
a message, and a disabled field and its button are dimmed.

The server renders the field with its list closed. After the page hydrates, the
field reaches three states that only the client part produces:

- `list-open`: the list is open, with the first option active.
- `selected-list-open`: the list is open after a choice, with the chosen option
  active.
- `no-results`: the typed text matches no option, and the list says so.

The component also keeps the following, beside the specified behaviour:

- It owns the chosen option, from `defaultValue` when uncontrolled, or reports
  each change through `onValueChange` and shows `value` when controlled.
- Typing filters the options to those that contain the typed text, in any case.
- Leaving the field with text that is an option's text, in any case, chooses
  that option.
- Enter with the list closed and typed text in the field settles that text the
  same way and does not submit the form; with nothing typed, Enter submits the
  form as usual.
- Text typed before the page hydrates is kept.
- An uncontrolled field follows a reset of its form.
- It generates the field's `role`, `type`, `autocomplete` and ARIA attributes
  and the IDs derived from `id`, and drops those attributes, `hidden`, `list`
  and `readOnly` when passed to it.
- Client code is only in the internal part of `ComboBox` that renders the field,
  its buttons, the list and the status message, because all of them change with
  what is typed, chosen and open.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label and the option text.
- Keeping each option's text unique, and giving `value` as one of the options
  or `''`.
- The `id` of the field, unique on the page.
- Validating the value in the form and on the server.
