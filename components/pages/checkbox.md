---
name: Checkbox
slug: checkbox
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A native checkbox with a styled label, for one choice among several that a person can select independently.
styles-class: pathable-checkbox
variants:
  - axis: style
    default: default
    values:
      - value: default
        description: The standard box beside its label.
        styles: none
        react:
          prop: variant
          value: default
      - value: tile
        description: A bordered box with a larger tap target; add it to every choice in a group.
        styles: pathable-checkbox__input--tile
        react:
          prop: variant
          value: tile
react:
  export: Checkbox
  props:
    - name: label
      description: The visible label and the input's accessible name.
    - name: description
      description: An optional line of extra text inside the label, below the label text.
    - name: id
      description: The input's ID, which the label's `for` points at; a generated ID when omitted, so a passed one must be unique.
    - name: indeterminate
      description: Draws the dash through `data-indeterminate`; it does not set the input's `indeterminate` property.
    - name: ref
      description: A ref to the input element.
  additional-exports:
    - export: CheckboxGroup
      classes:
        - pathable-fieldset
        - pathable-legend
      props:
        - name: legend
          description: The question the group answers, shown as the fieldset's legend.
        - name: children
          description: The `Checkbox` choices.
        - name: ref
          description: A ref to the fieldset element.
accessibility:
  regions:
    - id: empty-box
      fixture: default
      selector: 'label[for="checkbox-default-transportation"]'
      pseudo: before
      inset: -4
    - id: checked-box
      fixture: checked
      selector: 'label[for="checkbox-checked-transportation"]'
      pseudo: before
      inset: -4
    - id: check-mark
      fixture: checked
      selector: 'label[for="checkbox-checked-transportation"]'
      pseudo: before
      inset: 2
      hide: image
    - id: indeterminate-box
      fixture: indeterminate
      selector: 'label[for="checkbox-indeterminate-all"]'
      pseudo: before
      inset: -4
    - id: dash
      fixture: indeterminate
      selector: 'label[for="checkbox-indeterminate-all"]'
      pseudo: before
      inset: 2
      hide: image
    - id: disabled-empty-box
      fixture: disabled
      selector: 'label[for="checkbox-disabled-housing"]'
      pseudo: before
      inset: -4
    - id: disabled-checked-box
      fixture: disabled
      selector: 'label[for="checkbox-disabled-snap"]'
      pseudo: before
      inset: -4
    - id: disabled-check-mark
      fixture: disabled
      selector: 'label[for="checkbox-disabled-snap"]'
      pseudo: before
      inset: 2
      hide: image
    - id: disabled-indeterminate-box
      fixture: disabled
      selector: 'label[for="checkbox-disabled-employment"]'
      pseudo: before
      inset: -4
    - id: disabled-dash
      fixture: disabled
      selector: 'label[for="checkbox-disabled-employment"]'
      pseudo: before
      inset: 2
      hide: image
    - id: tile-checked-box
      fixture: tile
      selector: 'label[for="checkbox-tile-text"]'
      pseudo: before
      inset: -4
    - id: tile-check-mark
      fixture: tile
      selector: 'label[for="checkbox-tile-text"]'
      pseudo: before
      inset: 2
      hide: image
    - id: tile-indeterminate-box
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-documents"]'
      pseudo: before
      inset: -4
    - id: tile-dash
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-documents"]'
      pseudo: before
      inset: 2
      hide: image
    - id: tile-disabled-checked-box
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-eligibility"]'
      pseudo: before
      inset: -4
    - id: tile-disabled-check-mark
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-eligibility"]'
      pseudo: before
      inset: 2
      hide: image
    - id: tile-disabled-indeterminate-box
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-referrals"]'
      pseudo: before
      inset: -4
    - id: tile-disabled-dash
      fixture: tile-states
      selector: 'label[for="checkbox-tile-states-referrals"]'
      pseudo: before
      inset: 2
      hide: image
  families:
    text-contrast:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    non-text-contrast:
      cases: [default, checked, indeterminate, tile, tile-states]
      regions:
        [
          empty-box,
          checked-box,
          check-mark,
          indeterminate-box,
          dash,
          tile-checked-box,
          tile-check-mark,
          tile-indeterminate-box,
          tile-dash,
        ]
    colour-alone:
      cases: [checked, indeterminate]
      cues:
        checked: A check mark inside the box.
        indeterminate: A dash inside the box.
      distinct:
        - [empty-box, checked-box, indeterminate-box]
    focus-visible:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    keyboard:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    name-role-state:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    target-size:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    reflow:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    text-resize:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    text-spacing:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
    forced-colours:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
      regions:
        [
          empty-box,
          checked-box,
          check-mark,
          indeterminate-box,
          dash,
          disabled-empty-box,
          disabled-checked-box,
          disabled-check-mark,
          disabled-indeterminate-box,
          disabled-dash,
          tile-checked-box,
          tile-check-mark,
          tile-indeterminate-box,
          tile-dash,
          tile-disabled-checked-box,
          tile-disabled-check-mark,
          tile-disabled-indeterminate-box,
          tile-disabled-dash,
        ]
      distinct:
        - [empty-box, checked-box, indeterminate-box]
        - [disabled-empty-box, disabled-checked-box, disabled-indeterminate-box]
        - [tile-disabled-checked-box, tile-disabled-indeterminate-box]
    reduced-motion:
      cases: [default, checked, indeterminate, disabled, tile, tile-states]
guarantees:
  - id: input-hidden
    claim: The native input is moved off-screen (position absolute, 999em to the left) but stays in the tab order, and the label draws the visible control.
  - id: box
    claim: 'The unchecked box is a 1.25rem (20 px at a 16 px root) square with 2 px rounded corners, a white fill and a 2 px outline in #00365c, drawn 2rem (32 px) to the left of the label text.'
  - id: label-layout
    claim: The label is inline-block with a 0.75rem (12 px) top margin and 2rem (32 px) of left padding, in normal weight, and shows a pointer cursor.
  - id: checked
    claim: 'A checked box is filled #015a76 with a 2 px #015a76 outline and a check mark centred in it.'
  - id: indeterminate
    claim: 'An input with the data-indeterminate attribute, or whose indeterminate property is true, shows a box filled #015a76 with a dash centred in it.'
  - id: disabled
    claim: 'A disabled input, or one with aria-disabled="true", shows its label in #757575 with a not-allowed cursor and a white box with a 2 px #757575 outline, and a checked or indeterminate one fills the box #757575.'
  - id: focus-ring
    claim: 'When the input has focus, the box shows a 0.25rem (4 px) solid #4899e8 outline 0.25rem (4 px) outside it, except on a focused tile input that is checked or indeterminate and does not have aria-disabled="true", where the outline is #00365c so it keeps 3:1 against the tile tint (an input with the disabled attribute cannot take focus).'
  - id: root-block
    claim: The root is display block, so each checkbox starts on its own line, unless the element is a bare input or has the hidden attribute.
  - id: description
    claim: A label description is a block inside the label, 0.88rem (the 2xs size, 14.08 px at a 16 px root) with a 0.5rem (8 px) top margin.
  - id: tile
    claim: With pathable-checkbox__input--tile on the input, the label is a box with a 2 px border in a light grey, 4 px rounded corners, 0.5rem (8 px) top margin and padding of 0.75rem (12 px) above and below, 1rem (16 px) at the end and 2.5rem (40 px) at the start, with the check box drawn inside the start padding.
  - id: tile-checked
    claim: 'A checked or indeterminate tile has a #015a76 border and a background of #015a76 at 10 percent opacity; a disabled tile has a lighter border and a white background.'
  - id: forced-colours-disabled
    claim: 'Under forced colours, a disabled or aria-disabled checked or indeterminate box keeps its #757575 fill and its white check mark or dash, so the mark stays visible and the two states look different in any palette.'
---

# Checkbox

A native checkbox with a styled label, for one choice among several that a
person can select independently. Put `pathable-checkbox` on a wrapper, and
put a `pathable-checkbox__input` and its `pathable-checkbox__label` inside it.
The class adds no roles: the native `<input type="checkbox">` carries the
semantics, so the control works with no JavaScript.

## When to use

- A set of choices where a person can pick any number, such as the supports a
  participant needs or the documents on file.
- A single proposition that a person accepts or declines, such as agreeing to
  appointment reminders.

Use something else when:

- the choices exclude each other, or the question is yes or no: use two
  `pathable-radio` choices;
- a setting takes effect the moment it changes: use a switch, which this
  package does not provide.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one group of checkboxes. Copy the one
closest to what you need.

<!-- examples -->

<!-- package: styles -->

An indeterminate state needs script. The `data-indeterminate` attribute only
draws the dash. A native checkbox has no HTML attribute for the state, so the
application sets the input's `indeterminate` property to `true` so assistive
technology reports it as mixed, and clears it when the person changes the box.
Updating the group's other choices is also the application's job.

<!-- /package -->

<!-- package: react -->

An indeterminate state needs script. The `indeterminate` prop only draws the
dash, by rendering `data-indeterminate`. A native checkbox has no HTML
attribute for the state, so the application sets the input's `indeterminate`
property to `true`, for example through `ref`, so assistive technology reports
it as mixed, and clears it when the person changes the box. Updating the
group's other choices is also the application's job.

<!-- /package -->

## Variants

There is one modifier, which is on the input and not on the wrapper: `pathable-checkbox__input--tile` draws the choice in a bordered box with a larger tap target. Add it to the input of every choice in a group.

<!-- variants -->

## Composition

- `pathable-checkbox`: one choice. It wraps the input and its label, and is
  `display: block`, so choices stack one per line. Put the class on a
  `<div>`; a bare `<input>` with the class keeps its inline layout. The
  selectors that draw the box are on the input and label classes, not on the
  root, so the root adds only the block layout.
- `pathable-checkbox__input`: the native `<input type="checkbox">`. It is
  hidden from sight and stays focusable.
- `pathable-checkbox__input--tile`: add it to the input of every choice in a
  group that uses tiles.
- `pathable-checkbox__label`: the `<label>`. It must follow the input as its
  next sibling, because the box, the check mark and the focus ring are drawn on
  the label from the input's state. Connect them with `for` and a matching
  input `id`.
- `pathable-checkbox__label-description`: an optional line of extra text inside
  the label, below the label text.
- Group related choices in a `pathable-fieldset` with a `pathable-legend` that
  asks the question, as in the examples. Give the checkboxes of a group the
  same `name` ending in `[]`, which lets a group repeat one name, and each its
  own `value`.
- Put help text in a `pathable-hint` before the first choice or inside a
  description.

Inside `pathable-dark-background`, a checkbox label keeps its own dark colour, so put it on a light surface (a `bg-white` block or a card) inside the dark container; there it keeps the colours it has outside the container, and the rest of the component's text and links are white and pale on the dark surface.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The pixel figures on this page assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The group name: a `<fieldset>` with a `<legend>` for a related set, or a
  visible `<label>` alone for a single checkbox.
- Every input's `id`, the label's `for`, and the `name` and `value` that are
  submitted.
- The checked, disabled and `aria-disabled` state. `disabled` removes the input
  from the tab order and from activation; `aria-disabled="true"` only changes
  how it looks and is announced, so the application must stop the change
  itself.
- The indeterminate state: setting and clearing the `indeterminate` property
  in script, and what it means for the other choices.
- Validation: any required marker, error message and `aria-describedby` link
  from the input to a hint or error.
- Layout beyond one choice per line, such as columns of choices.
- The disabled and `aria-disabled` state is shown by colour alone, a grey label
  and box, so the application says in text why a choice is unavailable.
- The surface: the accessibility claims hold on a white page background. On
  another background the application checks the contrast of the box, the mark,
  the focus ring and the label text.

<!-- /package -->

<!-- package: react -->

With React, `Checkbox` and `CheckboxGroup` change some of this:

- The group name is `CheckboxGroup`'s `legend`. A single checkbox with no
  group still needs a visible name of its own.
- `Checkbox` renders the label and wires its `for` to the input's `id`. It
  generates the `id` unless you pass one, and a passed `id` must be unique on
  the page. The `name` and `value` that are submitted are still yours.
- Native input attributes, `ref` and `className` go to the input, which is
  moved off-screen, so a utility class there has no visible effect. For
  spacing or layout around a choice, wrap it in your own element.
- `CheckboxGroup`'s native fieldset attributes, `ref` and `className` go to
  the `<fieldset>`.
- The checked, disabled and `aria-disabled` state is still yours.
  `aria-disabled="true"` only changes how the choice looks and is announced, so
  the application must stop the change itself.
- The `indeterminate` prop only draws the dash, by rendering
  `data-indeterminate`. The application still sets and clears the input's
  `indeterminate` property in script, for example through `ref`, so assistive
  technology reports a mixed state, and decides what it means for the other
  choices.
- Validation is still yours: any required marker, error message and
  `aria-describedby` link from the input to a hint or error.
- Layout beyond one choice per line, such as columns of choices, is still
  yours.

<!-- /package -->
