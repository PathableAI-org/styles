---
name: Text input
slug: text-input
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A text field, single-line or multi-line, with a bordered box, a brand focus ring and states for an error, a success and a disabled control.
styles-class: pathable-input
variants:
  - axis: width
    default: default
    values:
      - value: default
        description: Fills its container, up to 480 px
        styles: none
        react:
          prop: width
          value: default
      - value: 2xs
        description: A very short value, at most 5ex wide
        styles: pathable-input--2xs
        react:
          prop: width
          value: 2xs
      - value: xs
        description: A short code, at most 9ex wide
        styles: pathable-input--xs
        react:
          prop: width
          value: xs
      - value: sm
        description: A date or other short value, at most 13ex wide
        styles: pathable-input--sm
        react:
          prop: width
          value: sm
      - value: small
        description: 'The same width as `sm`'
        styles: pathable-input--small
        react:
          prop: width
          value: small
      - value: md
        description: A phone number or similar, at most 20ex wide
        styles: pathable-input--md
        react:
          prop: width
          value: md
      - value: medium
        description: 'The same width as `md`'
        styles: pathable-input--medium
        react:
          prop: width
          value: medium
      - value: lg
        description: A name, at most 30ex wide
        styles: pathable-input--lg
        react:
          prop: width
          value: lg
      - value: xl
        description: A long name or title, at most 40ex wide
        styles: pathable-input--xl
        react:
          prop: width
          value: xl
      - value: 2xl
        description: The longest single-line value, at most 50ex wide
        styles: pathable-input--2xl
        react:
          prop: width
          value: 2xl
  - axis: state
    default: default
    values:
      - value: default
        description: No validation result to show
        styles: none
        react:
          prop: state
          value: default
      - value: error
        description: 'The value is wrong; use with the group, label and message'
        styles: pathable-input--error
        react:
          prop: state
          value: error
      - value: success
        description: The value passed validation
        styles: pathable-input--success
        react:
          prop: state
          value: success
react:
  export: TextInput
  props:
    - name: label
      description: The visible label and the control's accessible name.
    - name: id
      description: The control's ID; a generated ID when omitted. The hint and error IDs derive from it.
    - name: hint
      description: Helper text shown between the label and the control; required when state is success.
    - name: error
      description: What is wrong, shown with the field; required when state is error.
    - name: required
      description: The native required attribute; it also adds the visible required marker to the end of the label. Set it on every required field.
    - name: multiline
      description: Renders a textarea instead of a single-line input. A multiline field takes no width, no error and only the default state.
    - name: ref
      description: A ref to the input, or to the textarea when multiline is set.
    - name: prefix
      description: Decorative content before the input, inside a pathable-input-group, such as an icon or a currency symbol; give a prefix or a suffix, not both, and not with multiline.
    - name: suffix
      description: Decorative content after the input, inside a pathable-input-group, such as a unit; give a prefix or a suffix, not both, and not with multiline.
accessibility:
  regions:
    - id: default-input
      fixture: default
      selector: '#text-input-default-name'
      inset: -4
    - id: with-hint-input
      fixture: with-hint
      selector: '#text-input-with-hint-case-number'
      inset: -4
    - id: error-input
      fixture: error
      selector: '#text-input-error-employer'
      inset: -4
    - id: success-input
      fixture: success
      selector: '#text-input-success-email'
      inset: -4
    - id: disabled-input
      fixture: disabled
      selector: '#text-input-disabled-case-number'
      inset: -4
    - id: aria-disabled-input
      fixture: aria-disabled
      selector: '#text-input-aria-disabled-case-number'
      inset: -4
    - id: readonly-input
      fixture: readonly
      selector: '#text-input-readonly-case-number'
      inset: -4
    - id: textarea-input
      fixture: textarea
      selector: '#text-input-textarea-note'
      inset: -4
  families:
    text-contrast:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    focus-visible:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    keyboard:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    name-role-state:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    target-size:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    reflow:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    text-resize:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    text-spacing:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    reduced-motion:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
    non-text-contrast:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
      regions:
        [
          aria-disabled-input,
          default-input,
          disabled-input,
          error-input,
          readonly-input,
          success-input,
          textarea-input,
          with-hint-input,
        ]
    colour-alone:
      cases: [error]
      cues:
        error: An error message in text above the input, and a thicker border on the input.
      distinct:
        - [default-input, error-input]
    forced-colours:
      cases:
        [
          aria-disabled,
          default,
          disabled,
          error,
          readonly,
          success,
          textarea,
          width-aliases,
          widths,
          with-hint,
        ]
      regions:
        [
          aria-disabled-input,
          default-input,
          disabled-input,
          error-input,
          readonly-input,
          success-input,
          textarea-input,
          with-hint-input,
        ]
      distinct:
        - [default-input, error-input]
guarantees:
  - id: box
    claim: The input is a block 40 px tall that fills its container up to 480 px, with a 1 px border in the theme's cool grey, 8 px of padding, square corners and an 8 px top margin.
  - id: text
    claim: The input text is in PathAble Blue, set in the body font at the form text size.
  - id: focus-ring
    claim: When the input is focused with the keyboard, it has a 2 px solid outline, offset 2 px, in the theme's focus ring colour, and in the system highlight colour in forced-colours mode.
  - id: disabled
    claim: A disabled input, or one with aria-disabled set to true, shows the theme's disabled text and background colours and a high-contrast border.
  - id: readonly
    claim: A read-only input looks like an enabled input, stays in the tab order, and its value can be selected and copied.
  - id: textarea
    claim: A textarea with the pathable-textarea class has the same border, padding, text, focus ring and disabled appearance as the input, and a fixed height that holds several lines of text.
  - id: form-width
    claim: Inside a pathable-form the input has no 480 px cap and fills its container, unless it carries a width modifier.
  - id: widths
    claim: The width modifiers set a maximum width of 5ex (2xs), 9ex (xs), 13ex (sm and small), 20ex (md and medium), 30ex (lg), 40ex (xl) and 50ex (2xl), and win over the form's own width rule.
  - id: error
    claim: With the error modifier, the input has a 4 px border in the theme's dark red, with 4 px less padding above and below to keep its height.
  - id: error-group
    claim: A pathable-form-group--error group and a pathable-label--error label mark the field with the error colour.
  - id: success
    claim: With the success modifier, the input has a 4 px border in the theme's dark green, with 4 px less padding above and below to keep its height.
---

# Text input

A text field, single-line or multi-line, with a bordered box, a brand focus ring
and states for an error, a success and a disabled control. Put `pathable-input`
on an `<input>` element.
The same class serves every text-like `type`, such as `text`, `email`, `tel`,
`search` and `password`; there are no per-type modifiers. A multi-line field is
a `<textarea>` with the `pathable-textarea` class.

## When to use

- A short free-text or formatted value: a name, a case number, an email
  address, a phone number.
- A value that runs over several lines, such as a case note: use a
  `<textarea class="pathable-textarea">`.

Use something else when:

- the value is one of a fixed set: use `pathable-select`, or radios in a
  `pathable-fieldset`;
- the field needs a prefix or suffix inside the box: use
  `pathable-input-group`.

Input masks, date pickers, character counters and client-side validation need
JavaScript and are not part of this component.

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

Each state is complete markup for one use of the input. Copy the one closest to
what you need.

<!-- examples -->

## Variants

Add at most one modifier class from each axis to `pathable-input`. The error
and success modifiers also go on a `pathable-textarea`.

<!-- variants -->

A disabled input is not a modifier: use the `disabled` attribute, or
`aria-disabled="true"` to keep the control focusable. A value that can be
focused and copied but not changed uses the `readonly` attribute.

The focus ring is Bright Blue Brooks, #4899e8, or the focus ring colour of the
background it sits on, for a background that sets one (see
[Color utilities](utilities-color.md#backgrounds-that-set-the-focus-ring)). The border, text, error, success and
disabled colours are fixed when the package is built. The pixel figures on this
page assume a 16 px root font size.

## Composition

- `pathable-label`: names the input; connect it with `for` and the input's
  `id`. The label and the input are siblings, with no wrapper around them.
- `pathable-hint`: helper text between the label and the input. Use it for a
  visible success message as well, and point the input at it with
  `aria-describedby`.
- `pathable-error-message`: says what is wrong, placed between the label and the
  input.
- `pathable-form-group`: used only for an error. Put
  `pathable-form-group--error` on a group that wraps the label, the message and
  the input, `pathable-label--error` on the label and `pathable-input--error`
  on the input together.
- Inside [`pathable-form`](form.md) the input fills the form; elsewhere it is
  capped at 480 px.
- The input has no element classes.

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The label, with `for` matching the input's `id`, on every input. A
  placeholder is not a label.
- The `type`, `name`, `autocomplete` and `inputmode` that suit the value.
- The hint and error associations: the ids of the hint and the error message
  in `aria-describedby` on the input, and `aria-invalid="true"` while it has an
  error.
- Announcing an error that appears after the page loads, for example by
  inserting the message into a live region.
- A text cue for success: the green border is not enough on its own, so show a
  visible success message.
- Choosing a width that suits the expected value.
- The disabled and `aria-disabled` state. `disabled` removes the input from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: typing, pasting and the submitted value.
- The disabled and `aria-disabled` state is shown by colour alone: grey text
  on a grey background, and in forced colours the system grey text colour with
  a 2 px border in that colour. The application says in nearby visible text
  why the input is unavailable.
- The surface: the accessibility claims hold on a white page background. On
  another background the application checks the contrast of the input's
  border, the focus ring and the label, hint and error text.
- At least 1.25 rem of space to the left of a `pathable-form-group--error`
  group, from a viewport 64 em wide upward (20 px and 1024 px at a 16 px root
  font size). There the group moves 1.25 rem to the left so that its dark red
  bar hangs outside the field's left edge, as in USWDS, and a container with
  less left padding or margin clips the bar. Set the gutter in rem, not px, so
  it grows with the reader's font size.

<!-- /package -->

<!-- package: react -->

- The `label` on every field. TextInput renders the label and points its `for`
  at the control's `id`. A placeholder is not a label.
- An `id`, only when something else must link to the field. Otherwise
  TextInput generates one. An `id` you pass must be unique on the page.
- The `type`, `name`, `autoComplete` and `inputMode` that suit the value.
- `required` on a required field. TextInput adds the visible required marker,
  an `<abbr title="required">*</abbr>`, to the end of the label and passes
  `required` to the control. Explain the marker at the start of the form, for
  example with `requiredNote` on `Form`.
- The hint and error text, through `hint` and `error`. TextInput lists their
  ids in `aria-describedby` and sets `aria-invalid="true"` in the error state.
  Do not pass `aria-describedby` or `aria-invalid` yourself: TextInput owns
  them, its types refuse them, and it drops any value passed anyway.
- Announcing an error that appears after the page loads, for example by
  inserting the message into a live region.
- A text cue for success: the success state requires a `hint`, which is the
  visible success message. Write it to say what passed.
- Choosing a `width` that suits the expected value.
- The disabled and `aria-disabled` state. `disabled` removes the field from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: typing, pasting and the submitted value.
- Explaining why a field is disabled in nearby visible text: the disabled and
  `aria-disabled` state is shown by colour alone.
- At least 1.25 rem of space to the left of a TextInput with `state="error"`
  and no `prefix` or `suffix`, from a viewport 64 em wide upward (20 px and
  1024 px at a 16 px root font size). TextInput wraps an error field in a
  `pathable-form-group--error` group only without a prefix or suffix; with
  one, the field has no form group and needs no gutter. The group there moves
  1.25 rem to the left so that its dark red bar hangs outside the field's left
  edge, as in USWDS, and a container with less left
  padding or margin clips the bar. Set the gutter in rem, not px, so it grows
  with the reader's font size.

<!-- /package -->
