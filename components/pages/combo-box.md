---
name: Combo box
slug: combo-box
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
summary: A text field that filters a list of options and takes one of them.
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

A text field that filters a list of options and takes one of them. These styles
are internal: no consumer applies their classes. How the list opens, filters and
closes, how the arrow keys move through it and what is announced are specified
with the React implementation later; the styles provide none of that behaviour.

## When to use

- Choosing one value from a long list, where typing part of it finds it faster
  than scrolling.

## Guarantees

The field has a button that opens the list and, when it has `hidden` removed, a
button that clears the value, each 44 pixels wide and at least 44 pixels high.
A list with `hidden` is not shown. The option with `aria-selected="true"` is
filled and ringed. A list with no match shows a message, and a disabled field
and its button are dimmed.

<!-- accessibility -->

## The consumer owns

- Opening, filtering and closing the list, choosing and clearing a value, and
  keeping `aria-expanded`, `aria-activedescendant`, `aria-selected` and `hidden`
  in step.
- Moving through the options with the arrow keys, as they are not Tab stops.
- The label, the option text, the status message and sending the value with a
  form.
