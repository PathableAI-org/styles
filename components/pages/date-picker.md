---
name: Date picker
slug: date-picker
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field for a date, with a calendar to choose the date from.
react:
  export: DatePicker
  props:
    - name: label
      description: The visible text of the field's label and the field's accessible name. Required.
    - name: id
      description: The field's `id` is `<id>-input`, and the IDs of the hint, the error message and the calendar derive from `id` too.
    - name: name
      description: The name the field's text is sent with in a form.
    - name: disabled
      description: Disables the field and its button.
    - name: defaultValue
      description: The field's text at first, as `mm/dd/yyyy`, when the field holds its own state. Not with `value`.
    - name: value
      description: The field's text now, when your application holds the state. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the field's text when the reader types or chooses a date.
    - name: minDate
      description: The first date that can be chosen, as `YYYY-MM-DD`.
    - name: maxDate
      description: The last date that can be chosen, as `YYYY-MM-DD`.
    - name: invalidMessage
      description: The error message shown while the field is flagged as not holding a date it allows. Defaults to "Enter a valid date as mm/dd/yyyy."
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - calendar-open
    - month-selection
    - year-selection
    - restricted-range
    - invalid
    - today-not-shown
accessibility:
  states:
    - id: calendar-open-field
      fixture: calendar-open
      selector: '.pathable-date-picker__external-input'
    - id: calendar-open-toggle
      fixture: calendar-open
      selector: '.pathable-date-picker__button'
    - id: calendar-open-controls
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__row'
    - id: calendar-open-tab-stop
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__date[tabindex="0"]'
    - id: restricted-range-field
      fixture: restricted-range
      selector: '.pathable-date-picker__external-input'
    - id: restricted-range-toggle
      fixture: restricted-range
      selector: '.pathable-date-picker__button'
    - id: restricted-range-controls
      fixture: restricted-range
      selector: '.pathable-date-picker__calendar__row'
    - id: restricted-range-tab-stop
      fixture: restricted-range
      selector: '.pathable-date-picker__calendar__date[tabindex="0"]'
    - id: month-selection-field
      fixture: month-selection
      selector: '.pathable-date-picker__external-input'
    - id: month-selection-toggle
      fixture: month-selection
      selector: '.pathable-date-picker__button'
    - id: month-selection-tab-stop
      fixture: month-selection
      selector: '.pathable-date-picker__calendar__month[tabindex="0"]'
    - id: year-selection-field
      fixture: year-selection
      selector: '.pathable-date-picker__external-input'
    - id: year-selection-toggle
      fixture: year-selection
      selector: '.pathable-date-picker__button'
    - id: year-selection-previous-years
      fixture: year-selection
      selector: '.pathable-date-picker__calendar__previous-year-chunk'
    - id: year-selection-tab-stop
      fixture: year-selection
      selector: '.pathable-date-picker__calendar__year[tabindex="0"]'
    - id: year-selection-next-years
      fixture: year-selection
      selector: '.pathable-date-picker__calendar__next-year-chunk'
  regions:
    - id: toggle-icon
      fixture: default
      selector: '.pathable-date-picker__button'
      inset: 8
    - id: previous-year-icon
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__previous-year'
      inset: 8
    - id: previous-month-icon
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__previous-month'
      inset: 8
    - id: disabled-previous-year-icon
      fixture: restricted-range
      selector: '.pathable-date-picker__calendar__previous-year'
      inset: 8
    - id: disabled-previous-month-icon
      fixture: restricted-range
      selector: '.pathable-date-picker__calendar__previous-month'
      inset: 8
    - id: next-month-icon
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__next-month'
      inset: 8
    - id: next-year-icon
      fixture: calendar-open
      selector: '.pathable-date-picker__calendar__next-year'
      inset: 8
    - id: previous-years-icon
      fixture: year-selection
      selector: '.pathable-date-picker__calendar__previous-year-chunk'
      inset: 8
    - id: next-years-icon
      fixture: year-selection
      selector: '.pathable-date-picker__calendar__next-year-chunk'
      inset: 8
    - id: selected-date
      fixture: calendar-open
      selector: '[data-value="2026-06-15"]'
    - id: plain-date
      fixture: restricted-range
      selector: '[data-value="2026-06-15"]'
    - id: today-date
      fixture: calendar-open
      selector: '[data-value="2026-06-22"]'
    - id: other-date
      fixture: today-not-shown
      selector: '[data-value="2026-06-22"]'
  families:
    name-role-state:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    keyboard:
      cases:
        - default
        - default-date
        - calendar-open-field
        - calendar-open-toggle
        - calendar-open-controls
        - calendar-open-tab-stop
        - restricted-range-field
        - restricted-range-toggle
        - restricted-range-controls
        - restricted-range-tab-stop
        - month-selection-field
        - month-selection-toggle
        - month-selection-tab-stop
        - year-selection-field
        - year-selection-toggle
        - year-selection-previous-years
        - year-selection-tab-stop
        - year-selection-next-years
        - disabled
    target-size:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    reflow:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-resize:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-spacing:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-contrast:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    focus-visible:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    reduced-motion:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    forced-colours:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
      regions:
        - toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
        - previous-years-icon
        - next-years-icon
        - disabled-previous-year-icon
        - disabled-previous-month-icon
      distinct:
        - [selected-date, plain-date]
        - [today-date, other-date]
    non-text-contrast:
      cases:
        - default
        - default-date
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
      regions:
        - toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
        - previous-years-icon
        - next-years-icon
    colour-alone:
      cases: [calendar-open, restricted-range]
      cues:
        calendar-open: A bar under the selected date and a border around today.
        restricted-range: A bar under the selected date and a line through each unavailable date.
      distinct:
        - [selected-date, plain-date]
        - [today-date, other-date]
---

# Date picker

A text field for a date, with a calendar to choose the date from. The styles
are internal: no consumer applies their classes.

## When to use

- Choosing a date near today, or one where the day of the week matters.

## Guarantees

The button that opens the calendar and the buttons that move it are at least 44
pixels wide and high. A calendar with `hidden` is not shown. The date, month or
year in a cell with `aria-selected="true"` is filled and has a bar under its
text, the date with `aria-current="date"` has a border, and an unavailable date
is struck through. The dates of the months beside the one shown are dimmed. A
date the component flags is shown in error with its message.

Each grid of dates, months or years is one Tab stop: its focused cell's button
has `tabindex="0"` and the others `tabindex="-1"`, and the arrow keys reach
the others. The keyboard claims of the open calendar's states therefore check
the field, its button, the calendar's controls and each grid's one Tab stop.

The server renders the field with its calendar closed. After the page hydrates,
the field reaches six states that only the client part produces:

- `calendar-open`: the calendar is open on the month of the field's date, or of
  today.
- `month-selection`: the calendar shows the months.
- `year-selection`: the calendar shows 12 years.
- `restricted-range`: the calendar is open, with the dates outside `minDate`
  and `maxDate` unavailable.
- `invalid`: the field has lost focus with text that is not a date it allows,
  and has `aria-invalid="true"`, the error modifiers on the field and its label,
  and an error message after the hint.
- `today-not-shown`: the calendar is open on a month that does not hold
  today, so no date is marked as today.

The component also keeps the following, beside the specified behaviour:

- It owns the field's text, from `defaultValue` when uncontrolled, or reports
  each change through `onValueChange` and shows `value` when controlled. The
  text is what the reader typed, or a chosen date as `mm/dd/yyyy`.
- A typed date is read as month, day and four-digit year. A date outside
  `minDate` and `maxDate` is not valid.
- The calendar opens on the field's date, or on today, moved into the allowed
  range.
- Text typed before the page hydrates is kept.
- An uncontrolled field follows a reset of its form.
- It generates the field's `type`, `autocomplete` and, in `aria-describedby`,
  the IDs of the hint and of the error message while it shows, keeping any
  `aria-describedby` you pass after them. It
  drops `type`, `autocomplete`, `role`, `hidden`, `list`, `min`, `max`,
  `readOnly`, `aria-controls`, `aria-expanded`, `aria-haspopup`, `aria-hidden`,
  `aria-label` and `aria-labelledby` when passed to it.
- The month names, weekday names and control names are in English.
- Client code is only in the internal part of `DatePicker` that renders the
  label, the hint, the error message, the field, its button, the calendar and
  the status message, because what they show changes with what is typed, chosen
  and open. The hint, which does not change, is there to keep their order.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label text.
- The `id` of the field, unique on the page.
- Validating the date in the form and on the server.
