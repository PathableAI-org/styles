---
name: Tooltip
slug: tooltip
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A button with a short description that opens on hover or focus.
react:
  export: Tooltip
  props:
    - name: children
      description: The button's content, which is its accessible name. Required.
    - name: content
      description: The tooltip's text, which describes the button. Required.
    - name: position
      description: The side of the button the tooltip prefers to open on, `top` (the default), `bottom`, `left` or `right`.
    - name: className
      description: Utility classes added after the component classes on the button.
    - name: ref
      description: A ref to the button element.
  client-only:
    - open
    - open-bottom
    - open-left
    - open-right
accessibility:
  families:
    name-role-state:
      cases: [default, open, open-bottom, open-left, open-right]
    keyboard:
      cases: [default, open, open-bottom, open-left, open-right]
    target-size:
      cases: [default, open, open-bottom, open-left, open-right]
    reflow:
      cases: [default, open, open-bottom, open-left, open-right]
    text-resize:
      cases: [default, open, open-bottom, open-left, open-right]
    text-spacing:
      cases: [default, open, open-bottom, open-left, open-right]
    text-contrast:
      cases: [default, open, open-bottom, open-left, open-right]
    focus-visible:
      cases: [default, open, open-bottom, open-left, open-right]
    forced-colours:
      cases: [default, open, open-bottom, open-left, open-right]
    non-text-contrast:
      cases: [default, open, open-bottom, open-left, open-right]
    colour-alone:
      not-applicable: The open state is shown by the tooltip and its text appearing, not by any change of colour.
    reduced-motion:
      cases: [default, open, open-bottom, open-left, open-right]
---

# Tooltip

A button with a short description that opens on hover or focus. Use it through
the `@pathableai/react` `Tooltip`: the package ships the styles with the
component, so no consumer applies its classes. The behaviour specification
`tooltip.feature` states how the tooltip opens and closes.

## When to use

- A short, plain-text hint that adds to what a button's name already says.
  Text the reader needs in order to act belongs on the page, not in a tooltip.

## Guarantees

The button is described by the tooltip, open or closed, and the tooltip never
replaces the button's name.

The server renders the button with its tooltip closed. After the page hydrates,
the tooltip reaches four states that only the client part produces, one for
each `position`:

- `open`: above the button, the default.
- `open-bottom`: below the button.
- `open-left`: to the left of the button.
- `open-right`: to the right of the button.

The component also keeps the following, beside the specified behaviour:

- It opens at once, with no delay, and stays open while the button has focus,
  even when the pointer leaves it.
- A closed tooltip has the `hidden` attribute.
- The side `position` names is the preferred one. Where the browser supports
  CSS anchor positioning, a tooltip the viewport would cut off moves to the
  opposite side, then below the button, and one above or below the button can
  also shift sideways. Other browsers keep the named side.
- The trigger is always a `button` with `type="button"`, and the tooltip's text
  is its own content, which the server renders.
- It has no prop that holds the open state: `open`, `defaultOpen` and
  `onOpenChange` are refused.
- It generates `aria-describedby`, `type`, `hidden` and the tooltip's `id`, and
  drops any of those attributes passed to it.
- Client code is the exception to server safety: it is only in the internal
  part of `Tooltip` that renders the button and the tooltip, because both
  decide whether the tooltip is open.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The button's content and the tooltip's text.
- Room on the page for the tooltip on the side `position` names, in browsers
  without CSS anchor positioning.
- No element around the tooltip that contains fixed-position elements, such
  as one with a `transform`, `filter`, `contain` or `container-type`, in
  browsers with CSS anchor positioning. Such an element confines the tooltip,
  and one no larger than the button leaves the tooltip over the button.
- What pressing the button does.
