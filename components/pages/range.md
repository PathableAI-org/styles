---
name: Range slider
slug: range
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A native slider for choosing a number within a range, drawn as a rounded track with a round thumb.
styles-class: pathable-range
variants: []
react:
  export: RangeSlider
  props:
    - name: label
      description: The visible label and the slider's accessible name.
    - name: id
      description: The input's ID; a generated ID when omitted. The hint ID derives from it.
    - name: hint
      description: Helper text shown between the label and the slider.
    - name: ref
      description: A ref to the input element.
accessibility:
  regions:
    - id: default-slider
      fixture: default
      selector: '#range-default-hours'
      inset: -4
    - id: with-hint-slider
      fixture: with-hint
      selector: '#range-with-hint-hours'
      inset: -4
    - id: disabled-slider
      fixture: disabled
      selector: '#range-disabled-hours'
      inset: -4
    - id: aria-disabled-slider
      fixture: aria-disabled
      selector: '#range-aria-disabled-hours'
      inset: -4
  families:
    text-contrast:
      cases: [default, with-hint, disabled, aria-disabled]
    non-text-contrast:
      cases: [default, with-hint]
      regions: [default-slider, with-hint-slider]
    colour-alone:
      not-applicable: The slider has no state to claim here. Its value is shown by where the thumb sits on the track, and the disabled state, shown by colour alone, is not claimed under colour-alone, as on every component page; The consumer owns says the application explains in text why a disabled slider is unavailable.
    focus-visible:
      cases: [default, with-hint, disabled, aria-disabled]
    keyboard:
      cases: [default, with-hint, disabled, aria-disabled]
    name-role-state:
      cases: [default, with-hint, disabled, aria-disabled]
    target-size:
      cases: [default, with-hint, disabled, aria-disabled]
    reflow:
      cases: [default, with-hint, disabled, aria-disabled]
    text-resize:
      cases: [default, with-hint, disabled, aria-disabled]
    text-spacing:
      cases: [default, with-hint, disabled, aria-disabled]
    forced-colours:
      cases: [default, with-hint, disabled, aria-disabled]
      regions:
        [
          default-slider,
          with-hint-slider,
          disabled-slider,
          aria-disabled-slider,
        ]
    reduced-motion:
      cases: [default, with-hint, disabled, aria-disabled]
guarantees:
  - id: track
    claim: The slider fills its container up to 480 px, with a track 16 px tall, fully rounded, with a 2 px border in the theme's PathAble Blue and a light grey background.
  - id: thumb
    claim: The thumb is a 20 px circle with a light grey background and a 2 px PathAble Blue ring, centred on the track.
  - id: focus-ring
    claim: When the slider is focused with the keyboard, it has a 2 px solid outline, offset 2 px, in the theme's focus ring colour, and the thumb turns white with a 2 px blue ring.
  - id: disabled
    claim: A disabled slider, or one with aria-disabled set to true, shows the theme's disabled grey on the track and the thumb and a not-allowed cursor.
  - id: form-width
    claim: Inside a pathable-form the slider has no 480 px cap and fills its container, unless it carries one of the maxw-mobile, maxw-mobile-lg, maxw-tablet or maxw-desktop width utilities.
  - id: forced-colors
    claim: In forced-colours mode the thumb keeps a transparent 2 px outline so the system draws it, the focus ring uses the system highlight colour and a disabled track has a grey-text border.
---

# Range slider

A native slider for choosing a number within a range, drawn as a rounded track
with a round thumb. Put `pathable-range` on an `<input type="range">`. The
class adds no role: the element's native slider role is kept. The package ships
no JavaScript, so there is no value readout.

## When to use

- A rough numeric choice where the exact value matters less than where it sits
  in the range, such as hours per week or a confidence level.
- A small range with a sensible step, so a person can reach any value with the
  arrow keys.

Use something else when:

- the person needs to type or read an exact number: use `pathable-input` with
  a numeric `inputmode`;
- there are a few named choices: use radio buttons (`pathable-radio`) or a
  select (`pathable-select`).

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

Each state is complete markup for one use of the slider. Copy the one closest
to what you need.

<!-- examples -->

## Variants

The slider has no modifier classes: there is one look. A disabled slider uses
the `disabled` attribute.

The track and thumb are styled through the browser's own slider parts, so the
exact drawing differs a little between browsers.

## Composition

<!-- package: styles -->

- `pathable-label`: names the slider; connect it with `for` and the input's
  `id`.
- `pathable-form-group`: wraps the label, hint and slider of one field.
- `pathable-hint`: helper text between the label and the slider.
- A `disabled` slider cannot be focused; use `aria-disabled="true"` instead to
  keep it in the tab order.
- The element has no element classes.

<!-- /package -->

<!-- package: react -->

- `RangeSlider` renders the label, with `for` pointing at the input's `id`, and
  the slider. Pass the text as `label`.
- With a `hint`, `RangeSlider` wraps the field in `pathable-form-group` and
  renders the hint (`pathable-hint`) between the label and the slider.
- A `disabled` slider cannot be focused; use `aria-disabled="true"` instead to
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

- The label, with `for` matching the input's `id`, on every slider.
- The `min`, `max`, `step` and `value` attributes.
- The hint association: the id of the hint in `aria-describedby` on the input.
- A visible value readout where the person needs to see the number. The package
  ships no JavaScript readout, so the page must update one itself.
- `aria-valuetext` when the number alone is not meaningful, such as "20 hours
  per week" or "Medium", and keeping it in step with the value.
- The disabled and `aria-disabled` state. `disabled` removes the slider from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: arrow keys, Home and End, dragging, and the submitted value.
- The disabled and `aria-disabled` state is shown by colour alone: a grey
  track and thumb and, in forced colours, the track's 2 px border drawn in the
  system grey text colour instead of the system text colour. So the
  application says in nearby visible text why the slider is unavailable.
- The surface: the accessibility claims hold on a white page background. On
  another background the application checks the contrast of the track, the
  thumb, the focus ring and the label text.

<!-- /package -->

<!-- package: react -->

- The `label` on every slider. `RangeSlider` points its `for` at the input's
  `id`.
- An `id`, only when something else must link to the field. Otherwise
  `RangeSlider` generates one. An `id` you pass must be unique on the page.
- The `min`, `max`, `step` and `value` attributes. The examples use
  `defaultValue`; a `value` needs an `onChange` in a client component, or the
  slider cannot be moved.
- The hint text, through `hint`. `RangeSlider` puts its id in
  `aria-describedby`. Do not pass `aria-describedby` or `aria-invalid`
  yourself: `RangeSlider` owns them, its types refuse them, and it drops any
  value passed anyway.
- A visible value readout where the person needs to see the number. The package
  ships no JavaScript readout, so the page must update one itself.
- `aria-valuetext` when the number alone is not meaningful, such as "20 hours
  per week" or "Medium", and keeping it in step with the value.
- The disabled and `aria-disabled` state. `disabled` removes the slider from
  the tab order and stops changes; `aria-disabled="true"` only changes how it
  looks and is announced, so the application must stop the value changing
  itself: arrow keys, Home and End, dragging, and the submitted value.
- Explaining why a control is disabled in nearby visible text.

<!-- /package -->
