---
name: Select
slug: select
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A native drop-down list in a bordered box with an arrow icon, for choosing one value from a short fixed set.
styles-class: pathable-select
variants: []
react:
  export: Select
  props:
    - name: label
      description: The visible label and the control's accessible name.
    - name: id
      description: The control's ID; a generated ID when omitted. The hint and error IDs derive from it.
    - name: hint
      description: Helper text shown between the label and the control.
    - name: state
      description: The state of the field, default or error.
    - name: error
      description: What is wrong, shown with the field; required when state is error.
    - name: children
      description: The option and optgroup elements, passed to the select.
    - name: ref
      description: A ref to the select element.
accessibility:
  regions:
    - id: default-select
      fixture: default
      selector: '#select-default-pathway'
      inset: -4
    - id: with-hint-select
      fixture: with-hint
      selector: '#select-with-hint-format'
      inset: -4
    - id: error-select
      fixture: error
      selector: '#select-error-pathway'
      inset: -4
    - id: disabled-select
      fixture: disabled
      selector: '#select-disabled-cohort'
      inset: -4
    - id: aria-disabled-select
      fixture: aria-disabled
      selector: '#select-aria-disabled-cohort'
      inset: -4
  families:
    text-contrast:
      cases: [aria-disabled, default, disabled, error, with-hint]
    non-text-contrast:
      cases: [default, error, with-hint]
      regions: [default-select, error-select, with-hint-select]
    colour-alone:
      cases: [error]
      cues:
        error: An error message in text above the select, and a thicker border on the select.
      distinct:
        - [default-select, error-select]
    focus-visible:
      cases: [aria-disabled, default, disabled, error, with-hint]
    keyboard:
      cases: [aria-disabled, default, disabled, error, with-hint]
    name-role-state:
      cases: [aria-disabled, default, disabled, error, with-hint]
    target-size:
      cases: [aria-disabled, default, disabled, error, with-hint]
    reflow:
      cases: [aria-disabled, default, disabled, error, with-hint]
    text-resize:
      cases: [aria-disabled, default, disabled, error, with-hint]
    text-spacing:
      cases: [aria-disabled, default, disabled, error, with-hint]
    forced-colours:
      cases: [aria-disabled, default, disabled, error, with-hint]
      regions:
        [
          aria-disabled-select,
          default-select,
          disabled-select,
          error-select,
          with-hint-select,
        ]
      distinct:
        - [default-select, error-select]
    reduced-motion:
      cases: [aria-disabled, default, disabled, error, with-hint]
guarantees:
  - id: box
    claim: The select is a block 40 px tall that fills its container up to 480 px, with a 1 px border, a white background, square corners, an 8 px top margin and 32 px of padding on the right for the arrow.
  - id: arrow
    claim: The select hides the browser's own arrow and draws an up-and-down arrow icon 20 px square, 8 px from the right edge and centred vertically.
  - id: text
    claim: The selected value is set in Nunito at the form text size in the theme's PathAble Blue.
  - id: focus-ring
    claim: When the select is focused, it has a 2 px solid outline, offset 2 px, in the theme's focus ring colour.
  - id: disabled
    claim: A disabled select, or one with aria-disabled set to true, shows the theme's disabled text and background colours and a high-contrast border.
  - id: multiple
    claim: A select with the multiple attribute grows to the height of its list and shows no arrow icon and no right padding.
  - id: forced-colors
    claim: In forced-colours mode the select uses the browser's own list-box drawing, with no arrow icon and no right padding.
---

# Select

A native drop-down list in a bordered box with an arrow icon, for choosing one
value from a short fixed set. Put `pathable-select` on a `<select>` element
with `<option>` children. The class adds no role: the element's native
combobox or list box role is kept.

## When to use

- One choice from roughly four to fifteen options, such as a learning pathway,
  a session format or a provider.
- A list whose options the person is likely to know by name, so they need not
  see them all at once.

Use something else when:

- there are fewer than four options and all of them fit: use radio buttons
  (`pathable-radio`), so every option is visible;
- the list is very long and needs typing to filter it: that needs JavaScript
  and is not part of this component;
- the value is free text: use `pathable-input`.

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

Each state is complete markup for one use of the select. Copy the one closest
to what you need.

<!-- examples -->

## Variants

The select has no modifier classes: there is one look. The error state uses
`pathable-input--error` together with the group and label modifiers, and a
disabled select uses the `disabled` attribute.

In browsers that support `appearance: base-select` (currently Chromium) the
closed select's arrow is drawn with `::picker-icon`. Elsewhere the arrow is the
usual background image. The opened list is the browser's own in both.

## Composition

<!-- package: styles -->

- `pathable-label`: names the select; connect it with `for` and the select's
  `id`.
- `pathable-form-group`: wraps the label, hint, select and error message of
  one field.
- `pathable-hint`: helper text between the label and the select.
- `pathable-error-message`: says what is wrong, placed between the label and
  the select.
- For an error, put `pathable-form-group--error` on the group,
  `pathable-label--error` on the label and `pathable-input--error` on the
  select together.
- Start the list with `<option value>- Select -</option>`, an option with no
  value, so the field starts unanswered.
- A `disabled` select cannot be focused; use `aria-disabled="true"` instead to
  keep it in the tab order.
- The element has no element classes.

<!-- /package -->

<!-- package: react -->

- `Select` renders the label, with `for` pointing at the select's `id`, and
  the select. Pass the text as `label`.
- With a `hint` or an `error`, `Select` wraps the field in
  `pathable-form-group` and renders the hint (`pathable-hint`) or the error
  message (`pathable-error-message`) between the label and the select.
- For an error, pass `state="error"` with the `error` text. `Select` puts
  `pathable-form-group--error` on the group, `pathable-label--error` on the
  label and `pathable-input--error` on the select together.
- Start the list with `<option value="">- Select -</option>`, an option with no
  value, so the field starts unanswered.
- A `disabled` select cannot be focused; use `aria-disabled="true"` instead to
  keep it in the tab order.
- The element has no element classes.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The colours are fixed when the package is built. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The label, with `for` matching the select's `id`, on every select.
- The options, their values and their order.
- The hint and error associations: the ids of the hint and the error message
  in `aria-describedby` on the select, and `aria-invalid="true"` while it has
  an error.
- Announcing an error that appears after the page loads.
- The disabled and `aria-disabled` state. `disabled` removes the select from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: opening the list by keyboard or pointer, choosing an option, and the
  submitted value.
- The disabled and `aria-disabled` state is shown by colour alone in normal
  colours: grey text on a grey background. In forced colours the select has
  the system grey text colour and a 2 px border in that colour. The
  application says in nearby visible text why the select is unavailable. Avoid
  a disabled select where the person needs to read its value.
- The surface: the accessibility claims hold on a white page background. On
  another background the application checks the contrast of the select's
  border, the focus ring and the label, hint and error text.
- At least 1.25 rem of space to the left of a `pathable-form-group--error`
  group, from a viewport 64 em wide upward (20 px and 1024 px at a 16 px root
  font size). There the group moves 1.25 rem to the left so that its dark red
  bar hangs outside the field's left edge, as in USWDS, and a container with
  less left padding or margin clips the bar. Set the gutter in rem, not px, so
  it grows with the reader's font size.

<!-- /package -->

<!-- package: react -->

- The `label` on every select. `Select` points its `for` at the select's `id`.
- An `id`, only when something else must link to the field. Otherwise
  `Select` generates one. An `id` you pass must be unique on the page.
- The options, their values and their order, as `children`.
- The hint and error text, through `hint` and `error`. `Select` lists their
  ids in `aria-describedby` and sets `aria-invalid="true"` in the error state.
  Do not pass `aria-describedby` or `aria-invalid` yourself: `Select` owns
  them, its types refuse them, and it drops any value passed anyway.
- Announcing an error that appears after the page loads.
- The disabled and `aria-disabled` state. `disabled` removes the select from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: opening the list by keyboard or pointer, choosing an option, and the
  submitted value.
- Explaining why a control is disabled in nearby visible text, and avoiding a
  disabled select where the person needs to read its value.
- At least 1.25 rem of space to the left of a `Select` with `state="error"`,
  from a viewport 64 em wide upward (20 px and 1024 px at a 16 px root font
  size). `Select` wraps an error field in a `pathable-form-group--error`
  group, which there moves 1.25 rem to the left so that its dark red bar hangs
  outside the field's left edge, as in USWDS, and a container with less left
  padding or margin clips the bar. Set the gutter in rem, not px, so it grows
  with the reader's font size.

<!-- /package -->
