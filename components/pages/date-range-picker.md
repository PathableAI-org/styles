---
name: Date range picker
slug: date-range-picker
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A start date and an end date, each with a calendar that shows the range.
react:
  export: DateRangePicker
  props:
    - name: startLabel
      description: The visible text of the start field's label and its accessible name. Required.
    - name: endLabel
      description: The visible text of the end field's label and its accessible name. Required.
    - name: id
      description: The fields' `id`s are `<id>-start-input` and `<id>-end-input`, and the IDs of the hints, the error messages and the calendars derive from `id` too.
    - name: startName
      description: The name the start field's text is sent with in a form.
    - name: endName
      description: The name the end field's text is sent with in a form.
    - name: disabled
      description: Disables both fields and their buttons.
    - name: defaultStartValue
      description: The start field's text at first, as `mm/dd/yyyy`, when it holds its own state. Not with `startValue`.
    - name: startValue
      description: The start field's text now, when your application holds the state. Not with `defaultStartValue`.
    - name: onStartValueChange
      description: Called with the start field's text when the reader types or chooses a date.
    - name: defaultEndValue
      description: The end field's text at first, as `mm/dd/yyyy`, when it holds its own state. Not with `endValue`.
    - name: endValue
      description: The end field's text now, when your application holds the state. Not with `defaultEndValue`.
    - name: onEndValueChange
      description: Called with the end field's text when the reader types or chooses a date.
    - name: minDate
      description: The first date that can be chosen, as `YYYY-MM-DD`.
    - name: maxDate
      description: The last date that can be chosen, as `YYYY-MM-DD`.
    - name: invalidMessage
      description: The error message shown under a field while it is flagged as not holding a date it allows. Defaults to "Enter a valid date."
    - name: className
      description: Utility classes added after the component class on the root element.
  client-only:
    - end-calendar-open-empty
    - end-calendar-open
    - restricted-range
    - month-selection
    - year-selection
accessibility:
  states:
    - id: end-calendar-open-empty-start-field
      fixture: end-calendar-open-empty
      selector: '#date-range-picker-end-calendar-open-empty-start-input'
    - id: end-calendar-open-empty-start-toggle
      fixture: end-calendar-open-empty
      selector: '[aria-controls="date-range-picker-end-calendar-open-empty-start-calendar"]'
    - id: end-calendar-open-empty-end-field
      fixture: end-calendar-open-empty
      selector: '#date-range-picker-end-calendar-open-empty-end-input'
    - id: end-calendar-open-empty-end-toggle
      fixture: end-calendar-open-empty
      selector: '[aria-controls="date-range-picker-end-calendar-open-empty-end-calendar"]'
    - id: end-calendar-open-empty-controls
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__row'
    - id: end-calendar-open-empty-tab-stop
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__date[tabindex="0"]'
    - id: end-calendar-open-start-field
      fixture: end-calendar-open
      selector: '#date-range-picker-end-calendar-open-start-input'
    - id: end-calendar-open-start-toggle
      fixture: end-calendar-open
      selector: '[aria-controls="date-range-picker-end-calendar-open-start-calendar"]'
    - id: end-calendar-open-end-field
      fixture: end-calendar-open
      selector: '#date-range-picker-end-calendar-open-end-input'
    - id: end-calendar-open-end-toggle
      fixture: end-calendar-open
      selector: '[aria-controls="date-range-picker-end-calendar-open-end-calendar"]'
    - id: end-calendar-open-controls
      fixture: end-calendar-open
      selector: '.pathable-date-range-picker__calendar__row'
    - id: end-calendar-open-tab-stop
      fixture: end-calendar-open
      selector: '.pathable-date-range-picker__calendar__date[tabindex="0"]'
    - id: restricted-range-start-field
      fixture: restricted-range
      selector: '#date-range-picker-restricted-range-start-input'
    - id: restricted-range-start-toggle
      fixture: restricted-range
      selector: '[aria-controls="date-range-picker-restricted-range-start-calendar"]'
    - id: restricted-range-end-field
      fixture: restricted-range
      selector: '#date-range-picker-restricted-range-end-input'
    - id: restricted-range-end-toggle
      fixture: restricted-range
      selector: '[aria-controls="date-range-picker-restricted-range-end-calendar"]'
    - id: restricted-range-controls
      fixture: restricted-range
      selector: '.pathable-date-range-picker__calendar__row'
    - id: restricted-range-tab-stop
      fixture: restricted-range
      selector: '.pathable-date-range-picker__calendar__date[tabindex="0"]'
    - id: month-selection-start-field
      fixture: month-selection
      selector: '#date-range-picker-month-selection-start-input'
    - id: month-selection-start-toggle
      fixture: month-selection
      selector: '[aria-controls="date-range-picker-month-selection-start-calendar"]'
    - id: month-selection-end-field
      fixture: month-selection
      selector: '#date-range-picker-month-selection-end-input'
    - id: month-selection-end-toggle
      fixture: month-selection
      selector: '[aria-controls="date-range-picker-month-selection-end-calendar"]'
    - id: month-selection-tab-stop
      fixture: month-selection
      selector: '.pathable-date-range-picker__calendar__month[tabindex="0"]'
    - id: year-selection-start-field
      fixture: year-selection
      selector: '#date-range-picker-year-selection-start-input'
    - id: year-selection-start-toggle
      fixture: year-selection
      selector: '[aria-controls="date-range-picker-year-selection-start-calendar"]'
    - id: year-selection-end-field
      fixture: year-selection
      selector: '#date-range-picker-year-selection-end-input'
    - id: year-selection-end-toggle
      fixture: year-selection
      selector: '[aria-controls="date-range-picker-year-selection-end-calendar"]'
    - id: year-selection-tab-stop
      fixture: year-selection
      selector: '.pathable-date-range-picker__calendar__year[tabindex="0"]'
    - id: year-selection-next-years
      fixture: year-selection
      selector: '.pathable-date-range-picker__calendar__next-year-chunk'
  regions:
    - id: start-toggle-icon
      fixture: default
      selector: '[aria-controls="date-range-picker-default-start-calendar"]'
      inset: 8
    - id: end-toggle-icon
      fixture: default
      selector: '[aria-controls="date-range-picker-default-end-calendar"]'
      inset: 8
    - id: previous-year-icon
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__previous-year'
      inset: 8
    - id: previous-month-icon
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__previous-month'
      inset: 8
    - id: next-month-icon
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__next-month'
      inset: 8
    - id: next-year-icon
      fixture: end-calendar-open-empty
      selector: '.pathable-date-range-picker__calendar__next-year'
      inset: 8
    - id: disabled-previous-year-icon
      fixture: end-calendar-open
      selector: '.pathable-date-range-picker__calendar__previous-year'
      inset: 8
    - id: disabled-previous-month-icon
      fixture: end-calendar-open
      selector: '.pathable-date-range-picker__calendar__previous-month'
      inset: 8
    - id: disabled-previous-years-icon
      fixture: year-selection
      selector: '.pathable-date-range-picker__calendar__previous-year-chunk'
      inset: 8
    - id: next-years-icon
      fixture: year-selection
      selector: '.pathable-date-range-picker__calendar__next-year-chunk'
      inset: 8
    - id: range-start-date
      fixture: end-calendar-open
      selector: '[data-value="2026-06-10"]'
    - id: range-start-plain-date
      fixture: end-calendar-open-empty
      selector: '[data-value="2026-06-10"]'
    - id: range-end-date
      fixture: end-calendar-open
      selector: '[data-value="2026-06-18"]'
    - id: range-end-plain-date
      fixture: end-calendar-open-empty
      selector: '[data-value="2026-06-18"]'
    - id: within-range-date
      fixture: end-calendar-open
      selector: '[data-value="2026-06-14"]'
    - id: within-range-plain-date
      fixture: end-calendar-open-empty
      selector: '[data-value="2026-06-14"]'
    - id: unavailable-date
      fixture: end-calendar-open
      selector: '[data-value="2026-06-09"]'
    - id: unavailable-plain-date
      fixture: end-calendar-open-empty
      selector: '[data-value="2026-06-09"]'
    - id: restricted-date
      fixture: restricted-range
      selector: '[data-value="2026-06-01"]'
    - id: restricted-plain-date
      fixture: end-calendar-open-empty
      selector: '[data-value="2026-06-01"]'
  families:
    name-role-state:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    keyboard:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty-start-field
        - end-calendar-open-empty-start-toggle
        - end-calendar-open-empty-end-field
        - end-calendar-open-empty-end-toggle
        - end-calendar-open-empty-controls
        - end-calendar-open-empty-tab-stop
        - end-calendar-open-start-field
        - end-calendar-open-start-toggle
        - end-calendar-open-end-field
        - end-calendar-open-end-toggle
        - end-calendar-open-controls
        - end-calendar-open-tab-stop
        - restricted-range-start-field
        - restricted-range-start-toggle
        - restricted-range-end-field
        - restricted-range-end-toggle
        - restricted-range-controls
        - restricted-range-tab-stop
        - month-selection-start-field
        - month-selection-start-toggle
        - month-selection-end-field
        - month-selection-end-toggle
        - month-selection-tab-stop
        - year-selection-start-field
        - year-selection-start-toggle
        - year-selection-end-field
        - year-selection-end-toggle
        - year-selection-tab-stop
        - year-selection-next-years
        - disabled
    target-size:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    reflow:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-resize:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-spacing:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    text-contrast:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    focus-visible:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    reduced-motion:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
        - disabled
    forced-colours:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
      regions:
        - start-toggle-icon
        - end-toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
        - disabled-previous-year-icon
        - disabled-previous-month-icon
        - disabled-previous-years-icon
        - next-years-icon
      distinct:
        - [range-start-date, range-start-plain-date]
        - [range-end-date, range-end-plain-date]
        - [within-range-date, within-range-plain-date]
        - [unavailable-date, unavailable-plain-date]
        - [restricted-date, restricted-plain-date]
    non-text-contrast:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - month-selection
        - year-selection
      regions:
        - start-toggle-icon
        - end-toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
        - next-years-icon
    colour-alone:
      cases: [end-calendar-open, restricted-range]
      cues:
        end-calendar-open: A solid bar under the start and end dates, a dotted line under each date between them and a line through each unavailable date.
        restricted-range: A line through each unavailable date.
      distinct:
        - [range-start-date, range-start-plain-date]
        - [range-end-date, range-end-plain-date]
        - [within-range-date, within-range-plain-date]
        - [unavailable-date, unavailable-plain-date]
        - [restricted-date, restricted-plain-date]
---

# Date range picker

A start date and an end date, each with a calendar that shows the range.

Each is a text field with a button and a calendar to choose the date from. The
styles are internal: no consumer applies their classes.

## When to use

- Choosing the first and last day of a period, such as a program or a stay.

## Guarantees

The buttons that open a calendar and the buttons that move it are at least 44
pixels wide and high. A calendar with `hidden` is not shown, and an open one lies
over what follows it. In the calendar, a date in a cell with
`aria-selected="true"` and the date at the other end of the range are filled and
have a bar under their text. The outer corners of the first and last date of the
range are rounded. A date within the range is tinted and has a dotted line under
its text. An unavailable date is struck through. A date a field flags is shown in
error with its message.

Each grid of dates, months or years is one Tab stop: its focused cell's button
has `tabindex="0"` and the others `tabindex="-1"`, and the arrow keys reach
the others. The keyboard claims of the open calendar's states therefore check
both fields, both buttons, the calendar's controls and the grid's one Tab stop.

The server renders both fields with their calendars closed. After the page
hydrates, the component reaches five states that only the client part produces:

- `end-calendar-open-empty`: the end calendar is open and neither field holds a
  date.
- `end-calendar-open`: the end calendar is open on the chosen range.
- `restricted-range`: the end calendar is open, with the dates outside `minDate`
  and `maxDate` unavailable.
- `month-selection`: the end calendar shows the months.
- `year-selection`: the end calendar shows 12 years.

The start calendar uses the same markup, with the start date's names.

An open calendar is a modal dialog that can lie over the other field, so the
component makes that field `inert` until the calendar closes.

The component also keeps the following, beside the specified behaviour:

- Each field owns its text, from `defaultStartValue` or `defaultEndValue` when
  uncontrolled, or reports each change and shows `startValue` or `endValue` when
  controlled. The text is what the reader typed, or a chosen date as
  `mm/dd/yyyy`.
- A date limits the other calendar once it is a whole date within `minDate` and
  `maxDate`, whether typed or chosen. An end date before the start date, or a
  start date after the end date, is not a date the field allows.
- A calendar opens on its field's date, or else on the other field's date, or
  else on today, moved into the allowed range.
- While both fields hold such dates, the calendars mark the range. While only the
  other field does, its date alone is marked.
- With `minDate` or `maxDate`, both hints say the limits after the format.
- A typed date is read as month, day and four-digit year.
- Text typed before the page hydrates is kept.
- An uncontrolled field follows a reset of its form.
- It generates each field's `type`, `autocomplete`, IDs and names, and the
  calendars' and buttons' ARIA. It drops `role`, `hidden`, `aria-controls`,
  `aria-expanded`, `aria-haspopup`, `aria-hidden`, `aria-label` and
  `aria-labelledby` when passed to it.
- The month names, weekday names and control names are in English.
- Client code is only in the internal parts that render the two fields, because
  each field's text limits the other's calendar.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label texts.
- The `id` of the component, unique on the page.
- Validating the dates, and their order, in the form and on the server.
