---
name: Time picker
slug: time-picker
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field that filters a list of times and takes one of them.
react:
  export: TimePicker
  props:
    - name: label
      description: The visible text of the field's label and the field's accessible name. It also names the status message, as "<label> results". Required.
    - name: hint
      description: Helper text between the label and the field. Defaults to "hh:mm am or pm".
    - name: minTime
      description: The first time listed, "HH:MM" in 24 hours. Defaults to "00:00".
    - name: maxTime
      description: No time after this one is listed, "HH:MM" in 24 hours. Defaults to "23:59".
    - name: step
      description: The minutes between two times listed. Defaults to 30.
    - name: id
      description: The field's `id` is `<id>-input`, and the label's, hint's, list's and options' IDs derive from `id` too.
    - name: name
      description: The name the chosen time is sent with in a form.
    - name: disabled
      description: Disables the field and its buttons.
    - name: defaultValue
      description: The time chosen at first, as the list shows it, such as "1:00pm", when the field holds its own state. Not with `value`.
    - name: value
      description: The time chosen now, when your application holds the state, or `''` for none. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the chosen time, or `''` when the choice is cleared.
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - list-open
    - selected-list-open
    - filtered
    - no-results
accessibility:
  states:
    - id: list-open-input
      fixture: list-open
      selector: '.pathable-time-picker__input'
    - id: list-open-toggle
      fixture: list-open
      selector: '.pathable-time-picker__toggle-list'
    - id: selected-list-open-input
      fixture: selected-list-open
      selector: '.pathable-time-picker__input'
    - id: selected-list-open-clear
      fixture: selected-list-open
      selector: '.pathable-time-picker__clear-input'
    - id: selected-list-open-toggle
      fixture: selected-list-open
      selector: '.pathable-time-picker__toggle-list'
    - id: filtered-input
      fixture: filtered
      selector: '.pathable-time-picker__input'
    - id: filtered-clear
      fixture: filtered
      selector: '.pathable-time-picker__clear-input'
    - id: filtered-toggle
      fixture: filtered
      selector: '.pathable-time-picker__toggle-list'
    - id: no-results-input
      fixture: no-results
      selector: '.pathable-time-picker__input'
    - id: no-results-clear
      fixture: no-results
      selector: '.pathable-time-picker__clear-input'
    - id: no-results-toggle
      fixture: no-results
      selector: '.pathable-time-picker__toggle-list'
  regions:
    - id: toggle-icon
      fixture: default
      selector: '.pathable-time-picker__toggle-list'
      inset: 8
    - id: clear-icon
      fixture: selected
      selector: '.pathable-time-picker__clear-input'
      inset: 8
    - id: plain-option
      fixture: list-open
      selector: '#time-picker-list-open-option-100-pm'
    - id: highlighted-option
      fixture: selected-list-open
      selector: '#time-picker-selected-list-open-option-100-pm'
  families:
    name-role-state:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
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
          filtered-input,
          filtered-clear,
          filtered-toggle,
          no-results-input,
          no-results-clear,
          no-results-toggle,
        ]
    target-size:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    reflow:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    text-resize:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    text-spacing:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    text-contrast:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    focus-visible:
      cases:
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
    forced-colours:
      cases: [default, list-open, selected, selected-list-open, filtered]
      regions: [toggle-icon, clear-icon]
      distinct:
        - [plain-option, highlighted-option]
    non-text-contrast:
      cases:
        [default, list-open, selected, selected-list-open, filtered, no-results]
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
        [
          default,
          list-open,
          selected,
          selected-list-open,
          filtered,
          no-results,
          disabled,
        ]
---

# Time picker

A text field that filters a list of times and takes one of them. Use it through
the `@pathableai/react` `TimePicker`: the package ships the styles with the
component, so no consumer applies its classes. The behaviour specification
`time-picker.feature` states how the list opens, filters and closes, how the
arrow keys move through it and what is announced.

## When to use

- Choosing a time of day from the times a service offers, such as an
  appointment, where the times are a fixed number of minutes apart.

## Guarantees

The field has a button that opens the list and, when a time is
chosen, a button that clears it, each 44 pixels wide and at least 44
pixels high. A closed list is not shown. The active time is filled and ringed. A
list with no match shows a message, and a disabled field and its button are
dimmed.

The server renders the field with its list closed. After the page hydrates, the
field reaches four states that only the client part produces:

- `list-open`: the list is open, with the first time active.
- `selected-list-open`: the list is open after a choice, with the chosen time
  active.
- `filtered`: the list is open with the times that match the typed text.
- `no-results`: the typed text matches no time, and the list says so.

The component also keeps the following, beside the specified behaviour:

- It lists the times from `minTime` to `maxTime`, `step` minutes apart, written
  such as "1:00pm". The value of the field is that text, not the 24-hour value,
  such as "13:00", that USWDS submits.
- It owns the chosen time, from `defaultValue` when uncontrolled, or reports
  each change through `onValueChange` and shows `value` when controlled.
- Typing filters the list to the times that start with the typed text,
  ignoring case and one leading zero of the hour, so "09" lists "9:00am"; an
  hour followed by "a" or "p" lists the times in that hour before or after
  noon. The filtering is the combo box's: USWDS turns it off for its time
  picker, keeping every time listed and making the first match active.
- Leaving the field with text that is a listed time's text, in any case, chooses
  that time.
- Enter with the list closed and typed text in the field settles that text the
  same way and does not submit the form; with nothing typed, Enter submits the
  form as usual.
- Text typed before the page hydrates is kept.
- An uncontrolled field follows a reset of its form.
- It generates the field's `role`, `type`, `autocomplete` and ARIA attributes
  and the IDs derived from `id`, and drops those attributes, `hidden`, `list`
  and `readOnly` when passed to it.
- Client code is only in the internal part of `TimePicker` that renders the
  field, its buttons, the list and the status message, because all of them
  change with what is typed, chosen and open.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label and the hint.
- Giving `minTime` and `maxTime` as "HH:MM" in 24 hours, and `value` as one of
  the listed times or `''`.
- The `id` of the field, unique on the page.
- Validating the value in the form and on the server.
