---
name: Modal
slug: modal
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A dialog over a dimmed page that asks the reader to respond before going on.
react:
  export: Modal
  props:
    - name: id
      description: "The dialog's `id`, unique on the page. Required. The opener's `aria-controls` names it, and the heading's and text's IDs derive from it, as `<id>-heading` and `<id>-description`."
    - name: openerLabel
      description: 'The text of the button that opens the modal.'
    - name: openerVariant
      description: "The opener's colour style, as on `Button`, without `outline`. The default is the main action."
    - name: heading
      description: 'The heading, which names the dialog.'
    - name: headingLevel
      description: "The heading's level, `2` to `6`. Required, with no default; choose the level that fits the page outline."
    - name: description
      description: 'The text under the heading, which describes the dialog.'
    - name: actions
      description: 'The footer buttons, in order, each a `label`, an optional `variant` and an optional `onClick`, which only a client component can pass. At least one is required, so that a forced-action modal can always be closed; the type is a non-empty tuple, so a list built at run time needs a first element written out. Each button closes the modal.'
    - name: size
      description: '`default` or `large`, which is wider, for content that needs the width.'
    - name: forceAction
      description: 'A forced-action modal has no close button and closes only from a footer button.'
    - name: sprite
      description: "The URL the icon sprite is served from, for the close button's icon. The default is `/assets/img/sprite.svg`; your application serves the file."
    - name: defaultOpen
      description: 'Whether the modal is open at first, when it holds its own state. The server renders it closed. Not with `open`.'
    - name: open
      description: 'Whether the modal is open now, when your application holds the state. Not with `defaultOpen`.'
    - name: onOpenChange
      description: 'Called with the new value each time the modal opens or closes.'
    - name: className
      description: 'Utility classes added after the component classes on the `<dialog>`.'
    - name: ref
      description: 'A ref to the `<dialog>` element.'
  client-only:
    - default
    - large
    - forced-action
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
      cases: [default, large, forced-action, closed, forced-action-closed]
    keyboard:
      cases: [default, large, forced-action, closed, forced-action-closed]
    target-size:
      cases: [default, large, forced-action, closed, forced-action-closed]
    reflow:
      cases: [default, large, forced-action, closed, forced-action-closed]
    text-resize:
      cases: [default, large, forced-action, closed, forced-action-closed]
    text-spacing:
      cases: [default, large, forced-action, closed, forced-action-closed]
    text-contrast:
      cases: [default, large, forced-action, closed, forced-action-closed]
    focus-visible:
      cases: [default, large, forced-action, closed, forced-action-closed]
    forced-colours:
      cases: [default, large, closed, forced-action-closed]
      regions: [close-icon-default, close-icon-large]
    non-text-contrast:
      cases: [default, large, closed, forced-action-closed]
      regions: [close-icon-default, close-icon-large]
    colour-alone:
      not-applicable: The modal shows no state, so nothing is told apart by colour.
    reduced-motion:
      cases: [default, large, forced-action, closed, forced-action-closed]
---

# Modal

A dialog over a dimmed page that asks the reader to respond before going on.
Use it through the `@pathableai/react` `Modal`: the package ships the styles
with the component, so no consumer applies its classes. The modal owns how it
opens and closes and where focus goes, and the behaviour specification
`modal.feature` states that behaviour.

## When to use

- A short decision or message that the reader must deal with before going on
  with the page.

## States

<!-- examples -->

## Guarantees

The component is a button that opens the modal, followed by the dialog, which
is the modal's outermost element; the button names the dialog in
`aria-controls`. An open modal dialog sits over a scrim that covers the whole
viewport, and scrolls within the viewport when it is taller than it. A closed
modal is a dialog without `open`, which stays in the page and is not shown. The
large size is wider than the default. A forced-action modal has no close
button.

The component also keeps the following, beside the specified behaviour:

- The server, and the page before hydration, show the button and the closed
  dialog. Opening needs the client, so the open states (`default`, `large` and
  `forced-action`) are reached only after hydration.
- It owns whether the modal is open, from `defaultOpen`, or shows `open` and
  reports each change through `onOpenChange`.
- It generates the dialog's `aria-labelledby`, `aria-describedby`,
  `data-force-action` and the derived IDs, and drops any of those attributes,
  `role`, `aria-modal`, `aria-label`, `hidden`, `open` and children passed to
  it.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The heading and text, the names of the buttons and what they do, and the
  heading level, through `headingLevel`, so that it fits the page outline.
- The order of the buttons: focus moves to the first one when the modal opens,
  so put the least destructive action first.
- The choice between a modal that can be closed and a forced-action one.
- The dialog's `id`, unique on the page.
- Serving the icon sprite, at `/assets/img/sprite.svg` or the URL passed as
  `sprite`.
- The contrast of anything it places around the component.
