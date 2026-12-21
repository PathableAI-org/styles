---
name: Modal
slug: modal
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
summary: A dialog over a dimmed page that asks the reader to respond before going on.
accessibility:
  regions:
    - id: close-icon-default
      fixture: default
      selector: '.pathable-modal__close .pathable-icon'
    - id: close-icon-large
      fixture: large
      selector: '.pathable-modal__close .pathable-icon'
  families:
    name-role-state:
      cases: [default, large, forced-action]
    keyboard:
      cases: [default, large, forced-action]
    target-size:
      cases: [default, large, forced-action]
    reflow:
      cases: [default, large, forced-action]
    text-resize:
      cases: [default, large, forced-action]
    text-spacing:
      cases: [default, large, forced-action]
    text-contrast:
      cases: [default, large, forced-action]
    focus-visible:
      cases: [default, large, forced-action]
    forced-colours:
      cases: [default, large]
      regions: [close-icon-default, close-icon-large]
    non-text-contrast:
      cases: [default, large]
      regions: [close-icon-default, close-icon-large]
    colour-alone:
      not-applicable: The modal shows no state, so nothing is told apart by colour.
    reduced-motion:
      cases: [default, large, forced-action]
---

# Modal

A dialog over a dimmed page that asks the reader to respond before going on.
These styles are internal: no consumer applies their classes. How a modal opens
and closes, where focus goes and what the Escape key does are specified with the
React implementation later; the styles provide none of that behaviour.

## When to use

- A short decision or message that the reader must deal with before going on
  with the page.

## Guarantees

The dialog sits over a scrim that covers the whole viewport, and scrolls within
it when it is taller than the viewport. A closed modal has `hidden` on its
overlay and is not shown. The large size is wider than the default. A
forced-action modal has no close button.

<!-- accessibility -->

## The consumer owns

- Opening and closing the modal, moving and containing focus, and the Escape
  key.
- The heading and text, the names of the buttons and what they do, and that the
  heading level fits the page outline.
- The choice between a modal that can be closed and a forced-action one.
