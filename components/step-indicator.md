---
name: Step indicator
slug: step-indicator
kind: static
summary: A horizontal progress bar for a multi-step process, one equal segment per step, with an optional heading that names the current step.
styles-class: pathable-step-indicator
variants:
  - axis: counters
    default: default
    values:
      - value: default
        description: Bars only, with the label under each bar.
        styles: none
        react:
          prop: counters
          value: default
      - value: counters
        description: A numbered circle on each bar, so the step order reads without the labels.
        styles: pathable-step-indicator--counters
        react:
          prop: counters
          value: counters
      - value: counters-sm
        description: The same with smaller circles, for dense layouts.
        styles: pathable-step-indicator--counters-sm
        react:
          prop: counters
          value: counters-sm
  - axis: align
    default: default
    values:
      - value: default
        description: Labels and bars start at the left of each segment.
        styles: none
        react:
          prop: align
          value: default
      - value: center
        description: 'Circles and labels centred on each segment; use with a counters modifier.'
        styles: pathable-step-indicator--center
        react:
          prop: align
          value: center
  - axis: labels
    default: default
    values:
      - value: default
        description: A visible label under each bar from 40em.
        styles: none
        react:
          prop: labels
          value: default
      - value: no-labels
        description: Bars and the heading only, for a short process whose steps need no names.
        styles: pathable-step-indicator--no-labels
        react:
          prop: labels
          value: no-labels
react:
  export: StepIndicator
  props:
    - name: steps
      description: The steps in order, as `{ label }` objects. At least one. The current step's label is also the heading text.
    - name: currentStep
      description: The one-based number of the current step. Throws a RangeError when it is not a whole number from 1 to the number of steps.
    - name: headingLevel
      description: The heading level, 2 to 6, chosen for the page outline. Required.
    - name: statusText
      description: 'The text in the page''s language: `step` (the hidden word before the number), `completed`, `notCompleted` and `totalSteps(total)` (the text after the number, such as "of 4"). Required.'
    - name: ref
      description: A ref to the div element.
accessibility:
  states:
    - id: centered-current
      fixture: centered
      selector: '.pathable-step-indicator__segment--current'
    - id: centered-complete
      fixture: centered
      selector: '.pathable-step-indicator__segment--complete'
    - id: counters-small-current
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--current'
    - id: counters-small-complete
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--complete'
    - id: counters-current
      fixture: counters
      selector: '.pathable-step-indicator__segment--current'
    - id: counters-complete
      fixture: counters
      selector: '.pathable-step-indicator__segment--complete'
    - id: default-current
      fixture: default
      selector: '.pathable-step-indicator__segment--current'
    - id: default-complete
      fixture: default
      selector: '.pathable-step-indicator__segment--complete'
    - id: no-labels-current
      fixture: no-labels
      selector: '.pathable-step-indicator__segment--current'
    - id: no-labels-complete
      fixture: no-labels
      selector: '.pathable-step-indicator__segment--complete'
  regions:
    - id: centered-complete-bar
      fixture: centered
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: after
    - id: centered-current-bar
      fixture: centered
      selector: '.pathable-step-indicator__segment--current'
      pseudo: after
    - id: centered-upcoming-bar
      fixture: centered
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: after
    - id: centered-complete-circle
      fixture: centered
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: before
    - id: centered-current-circle
      fixture: centered
      selector: '.pathable-step-indicator__segment--current'
      pseudo: before
    - id: centered-upcoming-circle
      fixture: centered
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: before
    - id: counters-small-complete-bar
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: after
    - id: counters-small-current-bar
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--current'
      pseudo: after
    - id: counters-small-upcoming-bar
      fixture: counters-small
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: after
    - id: counters-small-complete-circle
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: before
    - id: counters-small-current-circle
      fixture: counters-small
      selector: '.pathable-step-indicator__segment--current'
      pseudo: before
    - id: counters-small-upcoming-circle
      fixture: counters-small
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: before
    - id: counters-complete-bar
      fixture: counters
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: after
    - id: counters-current-bar
      fixture: counters
      selector: '.pathable-step-indicator__segment--current'
      pseudo: after
    - id: counters-upcoming-bar
      fixture: counters
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: after
    - id: counters-complete-circle
      fixture: counters
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: before
    - id: counters-current-circle
      fixture: counters
      selector: '.pathable-step-indicator__segment--current'
      pseudo: before
    - id: counters-upcoming-circle
      fixture: counters
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: before
    - id: default-complete-bar
      fixture: default
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: after
    - id: default-current-bar
      fixture: default
      selector: '.pathable-step-indicator__segment--current'
      pseudo: after
    - id: default-upcoming-bar
      fixture: default
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: after
    - id: no-labels-complete-bar
      fixture: no-labels
      selector: '.pathable-step-indicator__segment--complete'
      pseudo: after
    - id: no-labels-current-bar
      fixture: no-labels
      selector: '.pathable-step-indicator__segment--current'
      pseudo: after
    - id: no-labels-upcoming-bar
      fixture: no-labels
      selector: '.pathable-step-indicator__segment:nth-child(3)'
      pseudo: after
  families:
    text-contrast:
      cases: [centered, counters-small, counters, default, no-labels]
    non-text-contrast:
      cases: [centered, counters-small, counters, default, no-labels]
      regions:
        [
          centered-complete-bar,
          centered-current-bar,
          centered-upcoming-bar,
          centered-complete-circle,
          centered-current-circle,
          centered-upcoming-circle,
          counters-small-complete-bar,
          counters-small-current-bar,
          counters-small-upcoming-bar,
          counters-small-complete-circle,
          counters-small-current-circle,
          counters-small-upcoming-circle,
          counters-complete-bar,
          counters-current-bar,
          counters-upcoming-bar,
          counters-complete-circle,
          counters-current-circle,
          counters-upcoming-circle,
          default-complete-bar,
          default-current-bar,
          default-upcoming-bar,
          no-labels-complete-bar,
          no-labels-current-bar,
          no-labels-upcoming-bar,
        ]
    colour-alone:
      cases:
        [
          centered,
          counters-small,
          counters,
          default,
          no-labels,
          centered-current,
          centered-complete,
          counters-small-current,
          counters-small-complete,
          counters-current,
          counters-complete,
          default-current,
          default-complete,
          no-labels-current,
          no-labels-complete,
        ]
      cues:
        centered: The heading below the bar gives the current step number and name.
        counters-small: The heading below the bar gives the current step number and name.
        counters: The heading below the bar gives the current step number and name.
        default: The heading below the bar gives the current step number and name.
        no-labels: The heading below the bar gives the current step number and name.
        centered-current: The heading below the bar gives the current step number and name.
        centered-complete: A completed step has hidden text saying completed, and should show a visible mark besides its darker fill.
        counters-small-current: The heading below the bar gives the current step number and name.
        counters-small-complete: A completed step has hidden text saying completed, and should show a visible mark besides its darker fill.
        counters-current: The heading below the bar gives the current step number and name.
        counters-complete: A completed step has hidden text saying completed, and should show a visible mark besides its darker fill.
        default-current: The heading below the bar gives the current step number and name.
        default-complete: A completed step has hidden text saying completed, and should show a visible mark besides its darker fill.
        no-labels-current: The heading below the bar gives the current step number and name.
        no-labels-complete: A completed step has hidden text saying completed, and should show a visible mark besides its darker fill.
      distinct:
        - [centered-complete-bar, centered-current-bar, centered-upcoming-bar]
        - [
            counters-small-complete-bar,
            counters-small-current-bar,
            counters-small-upcoming-bar,
          ]
        - [counters-complete-bar, counters-current-bar, counters-upcoming-bar]
        - [default-complete-bar, default-current-bar, default-upcoming-bar]
        - [
            no-labels-complete-bar,
            no-labels-current-bar,
            no-labels-upcoming-bar,
          ]
    focus-visible:
      not-applicable: The component has no interactive element.
    keyboard:
      not-applicable: The component has no interactive element.
    name-role-state:
      cases: [centered, counters-small, counters, default, no-labels]
    target-size:
      not-applicable: The component has no interactive element.
    reflow:
      cases: [centered, counters-small, counters, default, no-labels]
    text-resize:
      cases: [centered, counters-small, counters, default, no-labels]
    text-spacing:
      cases: [centered, counters-small, counters, default, no-labels]
    forced-colours:
      cases:
        [
          centered,
          counters-small,
          counters,
          default,
          no-labels,
          centered-current,
          centered-complete,
          counters-small-current,
          counters-small-complete,
          counters-current,
          counters-complete,
          default-current,
          default-complete,
          no-labels-current,
          no-labels-complete,
        ]
      regions:
        [
          centered-complete-bar,
          centered-current-bar,
          centered-upcoming-bar,
          centered-complete-circle,
          centered-current-circle,
          centered-upcoming-circle,
          counters-small-complete-bar,
          counters-small-current-bar,
          counters-small-upcoming-bar,
          counters-small-complete-circle,
          counters-small-current-circle,
          counters-small-upcoming-circle,
          counters-complete-bar,
          counters-current-bar,
          counters-upcoming-bar,
          counters-complete-circle,
          counters-current-circle,
          counters-upcoming-circle,
          default-complete-bar,
          default-current-bar,
          default-upcoming-bar,
          no-labels-complete-bar,
          no-labels-current-bar,
          no-labels-upcoming-bar,
        ]
      distinct:
        - [centered-complete-bar, centered-current-bar, centered-upcoming-bar]
        - [
            counters-small-complete-bar,
            counters-small-current-bar,
            counters-small-upcoming-bar,
          ]
        - [counters-complete-bar, counters-current-bar, counters-upcoming-bar]
        - [default-complete-bar, default-current-bar, default-upcoming-bar]
        - [
            no-labels-complete-bar,
            no-labels-current-bar,
            no-labels-upcoming-bar,
          ]
    reduced-motion:
      cases: [centered, counters-small, counters, default, no-labels]
guarantees:
  - id: equal-segments
    claim: Segments share the row's width equally, each at most 15rem wide, with a 1 px margin on either side.
  - id: segment-bar
    claim: 'Each segment draws a 0.5rem-tall bar along its top edge, #919191 for an upcoming step, #001e33 for a complete step and #00365c for the current step.'
  - id: labels-by-width
    claim: Below a 40em viewport segment labels are not displayed, and from 40em each label shows left-aligned under its bar with 0.5rem between the bar and the label.
  - id: label-state
    claim: "From 40em an upcoming step's label is #565c65, a complete step's label is #001e33, and the current step's label is bold #00365c."
  - id: counter
    claim: 'The current-step number in the heading is a 2.5rem circle with its number centred, a #00365c background and white text.'
  - id: heading-size
    claim: 'The heading is bold #00365c at 1.13rem (the md size) with a 1rem top margin below a 40em viewport, and 1.5rem (the lg size) with a 2rem top margin from 40em.'
  - id: segment-counters
    claim: 'With the counters modifier, from 40em each segment shows its number in a 2.5rem circle centred on its bar, upcoming circles ringed #919191 with #565c65 numbers, complete circles #001e33 and the current circle #00365c with white numbers, and the last segment has no bar.'
  - id: segment-counters-small
    claim: With the counters-sm modifier the segment circles are 1.5rem across with 0.88rem (the 2xs size) numbers and the same colours as counters.
  - id: centered-segments
    claim: With the center modifier, from 40em the segment circles and labels are centred on each segment and the label text is centred.
  - id: no-labels
    claim: With the no-labels modifier no segment label is displayed at any width and the heading has a 1rem top margin from 40em.
---

# Step indicator

A horizontal progress bar for a multi-step process, one equal segment per step,
with an optional heading that names the current step. Put the class on a
`<div>` that holds an ordered list of segments and a header. It is not
interactive: steps are not links and the class adds no role or state.

## When to use

- Showing where the person is in a short, linear form or wizard, such as
  three to six steps.

Use something else when:

- the steps are instructions to read, not progress: use
  `pathable-process-list`;
- the person needs to move between steps: build that navigation in the
  application, and keep the step indicator as a display only.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The component imports its own stylesheet; no JavaScript is needed.

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one use of the step indicator. Copy the one
closest to what you need.

<!-- examples -->

## Variants

<!-- variants -->

<!-- package: styles -->

The state of each step is set on the segment, not on the block; see
Composition.

<!-- /package -->

<!-- package: react -->

The state of each step comes from `currentStep` on the component; see
Composition.

<!-- /package -->

The Nunito font is used throughout. The bar and label colours are PathAble Blue
`#00365c` for the current step, its darker grade `#001e33` for complete steps,
`#919191` for the upcoming bar and `#565c65` for the upcoming label text.

## Composition

<!-- package: styles -->

- `pathable-step-indicator` is the block, a `<div>`. It sets the body font at
  1rem with a line height of 1.2, a white background and a 2rem bottom
  margin. Below 40em it has a −1 px side margin so the first and last bars
  line up with the container edge.
- `pathable-step-indicator__segments` is the `<ol>` of steps: a flex row with
  no list markers, margin or padding.
- `pathable-step-indicator__segment` is one `<li>` per step. Add
  `pathable-step-indicator__segment--complete` to finished steps and
  `pathable-step-indicator__segment--current` to the one current step; a
  segment with neither is upcoming.
- `pathable-step-indicator__segment-label` is the `<span>` in each segment
  that holds the step's visible name. From 40em it sits 0.5rem below the bar.
  Below 40em it is not displayed. After the name, a complete step has a
  `pathable-sr-only` span reading "completed" and an upcoming step has one
  reading "not completed"; the current step has none.
- `pathable-step-indicator__header` is a flex row, aligned on the text
  baseline, under the segments. It holds the
  `pathable-step-indicator__heading`.
- `pathable-step-indicator__heading` is the heading, an `<h2>` in the
  examples. Its first child is `pathable-step-indicator__heading-counter`,
  which holds a `pathable-sr-only` "Step", then
  `pathable-step-indicator__current-step` (the circled number, 2.5rem across)
  and `pathable-step-indicator__total-steps` (for example "of 4", followed by
  a 0.5rem gap). Its second child is `pathable-step-indicator__heading-text`,
  the current step's name.
- The counters, centred and no-label modifiers go on the block and combine:
  --center goes with --counters or --counters-sm, and --center also
  combines with --no-labels. The numbers in the circles are drawn by the
  stylesheet from the segment order, so the segments carry no number in their
  text.
- Interactive steps, such as links to earlier steps or a button that moves on,
  are not part of this component.

<!-- /package -->

<!-- package: react -->

- StepIndicator renders the block `<div>`, the `<ol>` of segments, one `<li>`
  and segment label per step, and the header with the heading.
- Set `currentStep` to the one-based number of the current step. Earlier
  steps get `pathable-step-indicator__segment--complete` and a hidden
  `statusText.completed`; later steps get hidden `statusText.notCompleted`;
  the current step gets `pathable-step-indicator__segment--current` and
  `aria-current="step"`.
- The heading is an `<h2>` to `<h6>` set by `headingLevel`. It holds the
  hidden `statusText.step`, the current step's number, `statusText.totalSteps`
  and the current step's label as its text.
- `counters` sets `--counters` or `--counters-sm`, `align="center"` sets
  `--center` (only with a counters value; the types refuse it otherwise) and
  `labels="no-labels"` sets `--no-labels`. The numbers in the circles are
  drawn by the stylesheet, so the labels carry no number.
- With `labels="no-labels"` the component puts `aria-hidden="true"` on the
  `<ol>` and leaves `aria-current` off, so the heading carries the state.
- Other div attributes and `className` pass through to the block `<div>`,
  except `dangerouslySetInnerHTML`, which is not accepted.
- Interactive steps, such as links to earlier steps or a button that moves on,
  are not part of this component.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page.

Because segments stop at 15rem, a short process in a wide container leaves the
row's right-hand part empty.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Accessibility. Below 40em the labels are `display: none`, so they are hidden
  from assistive technology as well as from sight. Always include the heading
  with the current step's number and name, or another text equivalent. The
  examples mark the current segment with `aria-current="step"`: `step` is the
  WAI-ARIA value for the current step in a process and is an intentional
  accessibility choice of this component. The stylesheet does not depend on
  the value. Keep the "completed" and "not completed" text in the label, as in
  the examples, because the bars carry the state in colour only. With the
  no-labels modifier, hide the whole `<ol>` with `aria-hidden="true"` and rely
  on the heading.
- Keeping the classes and the text in step: the stylesheet does not count
  steps or work out which is current.
- The heading level, and the label text and its length.
- Layout around the block, including space above it.

<!-- /package -->

<!-- package: react -->

- Accessibility. Below 40em the labels are `display: none`, so they are hidden
  from assistive technology as well as from sight. The component always
  renders the heading with the current step's number and name. Give
  `statusText` in the page's language, because the bars carry the state in
  colour only.
- Which step is current: `currentStep` must move with the process, and it
  throws a RangeError when it is out of range.
- The heading level (`headingLevel`), and the label text and its length.
- Layout around the block, including space above it.

<!-- /package -->
