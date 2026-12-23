---
name: Date picker
slug: date-picker
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
summary: A text field for a date, with a calendar to choose the date from.
accessibility:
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
      fixture: restricted-range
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
        - calendar-open
        - restricted-range
        - month-selection
        - year-selection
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

A text field for a date, with a calendar to choose the date from. These styles
are internal: no consumer applies their classes. How the calendar opens, moves
and closes, how the keys move through it and what is announced are specified
with the behaviour later; the styles provide none of it.

## When to use

- Choosing a date near today, or one where the day of the week matters.

## Guarantees

The button that opens the calendar and the buttons that move it are at least 44
pixels wide and high. A calendar with `hidden` is not shown. The date, month or
year in a cell with `aria-selected="true"` is filled and has a bar under its
text, the date with `aria-current="date"` has a border, and an unavailable date
is struck through. A date with the
`pathable-date-picker__calendar__date--previous-month` or
`pathable-date-picker__calendar__date--next-month` modifier is dimmed.

<!-- accessibility -->

## The consumer owns

- Opening and closing the calendar, keeping focus in it while it is open, and
  keeping `aria-expanded`, `aria-selected`, `aria-current`, `disabled` and `hidden` in
  step.
- Applying the `pathable-date-picker__calendar__date--previous-month` and
  `pathable-date-picker__calendar__date--next-month` modifiers to the dates of
  the months beside the one shown.
- Moving through the dates, months and years with the arrow keys.
- Reading and validating the typed date, and announcing the month shown.
- The label, the format hint and sending the value with a form.
