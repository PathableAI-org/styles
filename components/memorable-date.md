---
name: Memorable date
slug: memorable-date
kind: static
summary: A group of separate month, day and year fields for a date the person knows by heart, such as a start date or an expiry date.
styles-class: pathable-memorable-date
variants: []
react:
  export: MemorableDate
  props:
    - name: legend
      description: The question the date answers, shown as the fieldset's legend.
    - name: id
      description: The base ID; a generated ID when omitted. The control IDs are the base with -month, -day and -year, and the hint and error IDs derive from it.
    - name: hint
      description: A format example shown between the legend and the controls.
    - name: state
      description: The state of the field, default or error.
    - name: error
      description: What is wrong, shown after the hint; required when state is error.
    - name: month
      description: Whether the month is a select or a text input.
    - name: monthProps
      description: Native attributes of the month control, select attributes for a select month and input attributes for a text month.
    - name: dayProps
      description: Native attributes of the day input.
    - name: yearProps
      description: Native attributes of the year input.
    - name: monthClassName
      description: Utility classes added after the month control's classes.
    - name: dayClassName
      description: Utility classes added after the day input's classes.
    - name: yearClassName
      description: Utility classes added after the year input's classes.
    - name: text
      description: Overrides of the English labels, the select prompt and the month names.
    - name: errorParts
      description: The controls that are wrong, any of month, day and year; all three by default. Only in the error state.
    - name: ref
      description: A ref to the fieldset element.
guarantees:
  - id: layout
    claim: The memorable date is a flex container that wraps, so the month, day and year groups sit in one row and move onto further lines when the container is too narrow.
  - id: group-spacing
    claim: Each form group in the memorable date has a 16 px top margin and a 16 px right margin, and is as wide as its content.
  - id: control-widths
    claim: The day and a text month input are 48 px wide, the year input is 72 px wide and the month select is 160 px wide.
  - id: number-inputs
    claim: A numeric input inside the memorable date hides the browser's spin buttons and contacts auto-fill button.
  - id: control-text
    claim: The month select and the day and year inputs use Nunito in the theme's PathAble Blue at the form text size, with the same border and focus ring as a text input.
accessibility:
  regions:
    - id: field
      fixture: error-part
      selector: '#memorable-date-error-part-day'
      inset: -4
    - id: error-field
      fixture: error-part
      selector: '#memorable-date-error-part-month'
      inset: -4
  families:
    text-contrast:
      cases: [default, error, text-month, error-part]
    non-text-contrast:
      cases: [default, error, text-month, error-part]
    colour-alone:
      cases: [error-part]
      cues:
        error-part: An error message in text above the fields, and a thicker border on the field that is wrong.
      distinct:
        - [field, error-field]
    focus-visible:
      cases: [default, error, text-month, error-part]
    keyboard:
      cases: [default, error, text-month, error-part]
    name-role-state:
      cases: [default, error, text-month, error-part]
    target-size:
      cases: [default, error, text-month, error-part]
    reflow:
      cases: [default, error, text-month, error-part]
    text-resize:
      cases: [default, error, text-month, error-part]
    text-spacing:
      cases: [default, error, text-month, error-part]
    forced-colours:
      cases: [default, error, text-month, error-part]
      distinct:
        - [field, error-field]
    reduced-motion:
      cases: [default, error, text-month, error-part]
---

# Memorable date

A group of separate month, day and year fields for a date the person knows by
heart, such as a start date or an expiry date. Put `pathable-memorable-date` on
a `<div>` inside a `pathable-fieldset`, after the legend and the hint. The
class adds no role and no label: the fieldset and its legend name the group.

## When to use

- A date the person remembers without a calendar, such as a date of birth, a
  program start date or a credential expiry date.
- A date that may be far in the past or the future, where paging through a
  calendar would be slow.

Use something else when:

- the person needs to pick a date near today from a calendar: this component
  does not offer one;
- the value is a single short text value: use `pathable-input`;
- the value is one of a fixed set: use `pathable-select`.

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

Each state is complete markup for one use of the memorable date. Copy the one
closest to what you need.

<!-- examples -->

## Variants

The memorable date has no modifier classes: there is one look. The month is
either a `pathable-select` in a form group with
`pathable-form-group--select`, or a two-digit `pathable-input`; both are shown
above.

## Composition

<!-- package: styles -->

- `pathable-fieldset` and `pathable-legend`: group the three fields and name
  the date they hold.
- `pathable-hint`: an example of the format, between the legend and the
  memorable date, linked to every control by `aria-describedby`.
- `pathable-form-group`: wraps one field. Add `pathable-form-group--month`,
  `pathable-form-group--day` or `pathable-form-group--year` for the field it
  holds, in that order.
- `pathable-form-group--select`: goes on the month group when the month is a
  select.
- `pathable-label`: names each field, linked with `for` and the control's
  `id`.
- `pathable-select`: the month as a select, with a `- Select -` first option
  that has no value.
- `pathable-input`: the day and year, and the month when it is text. Set
  `maxlength`, `pattern="[0-9]*"` and `inputmode="numeric"` so a phone shows a
  number keypad.
- For an error, wrap the fieldset in a `pathable-form-group` with
  `pathable-form-group--error`, put a `pathable-error-message` after the hint
  and add `pathable-input--error` to each control that is wrong.
- The element has no element classes.

<!-- /package -->

<!-- package: react -->

- `MemorableDate` renders the fieldset and its legend. Pass the legend as
  `legend`.
- `pathable-hint`: `MemorableDate` renders the hint between the legend and the
  memorable date, linked to every control by `aria-describedby`. Pass it as
  `hint`.
- `MemorableDate` renders a `pathable-form-group` for each field, with
  `pathable-form-group--month`, `pathable-form-group--day` or
  `pathable-form-group--year`, in that order.
- `MemorableDate` renders a `pathable-label` for each field, with `for`
  pointing at the control's `id`, and the controls with `pathable-input`, or
  `pathable-select` for the month.
- The month is a select by default, in a group with
  `pathable-form-group--select`, with a `- Select -` first option that has no
  value and the twelve month names. Pass `month="text"` for a two-digit text
  input.
- Every input has `maxlength`, `pattern="[0-9]*"` and `inputmode="numeric"`.
- For an error, pass `state="error"` with the `error` text. `MemorableDate`
  wraps the fieldset in `pathable-form-group--error` and renders the message
  after the hint. It adds `pathable-input--error` and `aria-invalid="true"` to
  each control named in `errorParts` (`'month'`, `'day'` or `'year'`), all
  three by default; pass `errorParts` when only some parts are wrong.
- The element has no element classes.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The colours are fixed when the package is built. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The legend text and the hint with an example in the format the person is
  expected to type.
- A unique `id` on every control, a matching `for` on its label, and the
  `name` of each part.
- The `aria-describedby` that links the hint, and the error message when there
  is one, to each control, and `aria-invalid="true"` on each control in error.
- Validating the date, and an error message that says what is wrong, such as
  which part is missing.
- Announcing an error that appears after the page loads.
- At least 1.25 rem of space to the left of a `pathable-form-group--error`
  group, from a viewport 64 em wide upward (20 px and 1024 px at a 16 px root
  font size). There the group moves 1.25 rem to the left so that its dark red
  bar hangs outside the field's left edge, as in USWDS, and a container with
  less left padding or margin clips the bar. Set the gutter in rem, not px, so
  it grows with the reader's font size.
- Contrast on any surface other than the white page surface the fixtures use.
  The claims hold on white; contrast on another surface is the application's.
- Any disabled state. The memorable date has none of its own and its fixtures
  show no disabled control. A disabled month, day or year control takes the
  select's or text input's disabled look, a grey fill and grey text, which is
  colour alone, so the application says in text why a part is disabled.

<!-- /package -->

<!-- package: react -->

- The legend text and the hint with an example in the format the person is
  expected to type, through `legend` and `hint`.
- An `id`, only when something else must link to the field. It is the base the
  control IDs derive from (`-month`, `-day` and `-year` added), and otherwise
  `MemorableDate` generates one. It must be unique on the page.
- The `name` of each part, through `monthProps`, `dayProps` and `yearProps`.
- The hint and error text, through `hint` and `error`. `MemorableDate` lists
  their ids in each control's `aria-describedby` and sets `aria-invalid="true"`
  on each control in `errorParts`. Inside `monthProps`, `dayProps` and
  `yearProps`, `MemorableDate` owns `id`, `className`, `children`,
  `dangerouslySetInnerHTML`, `aria-describedby` and `aria-invalid`, and on
  inputs also `type`, `maxLength`, `minLength`, `pattern` and `inputMode`: its
  types refuse them and it drops any value passed anyway. Add utility classes
  through `monthClassName`, `dayClassName` and `yearClassName`.
- Validating the date, and an error message that says what is wrong, such as
  which part is missing.
- Announcing an error that appears after the page loads.
- At least 1.25 rem of space to the left of a `MemorableDate` with
  `state="error"`, from a viewport 64 em wide upward (20 px and 1024 px at a
  16 px root font size). `MemorableDate` wraps an error field in a
  `pathable-form-group--error` group, which there moves 1.25 rem to the left
  so that its dark red bar hangs outside the field's left edge, as in USWDS,
  and a container with less left padding or margin clips the bar. Set the
  gutter in rem, not px, so it grows with the reader's font size.
- Contrast on any surface other than the white page surface the fixtures use.
  The claims hold on white; contrast on another surface is the application's.
- Any disabled state. `MemorableDate` has none of its own and its examples show
  no disabled control. A control disabled through `monthProps`, `dayProps` or
  `yearProps` takes the select's or text input's disabled look, a grey fill and
  grey text, which is colour alone, so the application says in text why a part
  is disabled.

<!-- /package -->
