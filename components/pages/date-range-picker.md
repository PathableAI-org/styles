---
name: Date range picker
slug: date-range-picker
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
summary: A start date and an end date, each with a calendar that shows the range.
accessibility:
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
    - id: disabled-next-year-icon
      fixture: restricted-range
      selector: '.pathable-date-range-picker__calendar__next-year'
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
        - disabled
    keyboard:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    target-size:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    reflow:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    text-resize:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    text-spacing:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    text-contrast:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    focus-visible:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    reduced-motion:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
        - disabled
    forced-colours:
      cases:
        - default
        - both-dates
        - end-calendar-open-empty
        - end-calendar-open
        - restricted-range
      regions:
        - start-toggle-icon
        - end-toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
        - disabled-previous-year-icon
        - disabled-previous-month-icon
        - disabled-next-year-icon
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
      regions:
        - start-toggle-icon
        - end-toggle-icon
        - previous-year-icon
        - previous-month-icon
        - next-month-icon
        - next-year-icon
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

Each is a text field with a button and a calendar to choose the date from. These
styles are internal: no consumer applies their classes. How the
calendars open, move and close, how one date limits the other, how the keys move
through the dates and what is announced are specified with the behaviour later;
the styles provide none of it.

## When to use

- Choosing the first and last day of a period, such as a program or a stay.

## Guarantees

The buttons that open a calendar and the buttons that move it are at least 44
pixels wide and high. A calendar with `hidden` is not shown, and an open one lies
over what follows it. In the calendar, a date in a cell with
`aria-selected="true"` and a date with the
`pathable-date-range-picker__calendar__date--range-date` modifier are filled and have a
bar under their text. The `pathable-date-range-picker__calendar__date--range-date-start`
and `pathable-date-range-picker__calendar__date--range-date-end` modifiers round the
outer corners of the first and last date of the range. A date with the
`pathable-date-range-picker__calendar__date--within-range` modifier is tinted and has a
dotted line under its text. An unavailable date is struck through.

<!-- accessibility -->

## The consumer owns

- Both fields' markup inside `pathable-date-range-picker`, each in a
  `pathable-form-group` with its own label, format hint and button names.
- Opening and closing each calendar, keeping focus in it while it is open, and
  keeping `aria-expanded`, `aria-selected`, `aria-current`, `disabled` and
  `hidden` in step.
- Applying the range modifiers to the dates of the chosen range, and the
  previous and next month modifiers to the dates of the months beside the one
  shown.
- Limiting each date by the other and by the earliest and latest dates allowed,
  and saying those limits in text.
- Moving through the dates, months and years with the arrow keys.
- Reading and validating the typed dates, and announcing the month shown.
- Sending the values with a form.
