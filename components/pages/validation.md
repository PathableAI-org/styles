---
name: Validation
slug: validation
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A text field with a checklist that shows which requirements its value meets.
react:
  export: Validation
  props:
    - name: id
      description: The field's `id`, unique on the page. Required. Every other `id` is derived from it, as `<id>-heading`, `<id>-checklist` and `<id>-hint`.
    - name: label
      description: The visible label of the field.
    - name: hint
      description: Text under the label that describes the field. Optional.
    - name: name
      description: The field's name in a form. Optional.
    - name: heading
      description: The text of the heading over the checklist, which also names the list and the status region.
    - name: headingLevel
      description: The level of that heading, `2` to `6`. Required, with no default; choose the level that fits the page outline.
    - name: requirements
      description: The requirements, each an `id`, a `label` and a `pattern`. The `pattern` is the source of a regular expression, as a string, so that the props can cross from a server component; a requirement is met when `new RegExp(pattern, 'u')` matches the value.
    - name: defaultValue
      description: The value at first, when the component holds its own value. Not with `value`.
    - name: value
      description: The value now, when your application holds it. Not with `defaultValue`.
    - name: onValueChange
      description: Called with the new value each time the value changes.
    - name: className
      description: Utility classes added after the component classes on the wrapper.
    - name: ref
      description: A ref to the wrapper element.
  client-only:
    - checking
    - partly-met
accessibility:
  regions:
    - id: check-mark
      fixture: partly-met
      selector: '.pathable-validation__item--checked'
      pseudo: before
    - id: unmet-mark
      fixture: partly-met
      selector: '.pathable-validation__item:not(.pathable-validation__item--checked)'
      pseudo: before
  families:
    name-role-state:
      cases: [default, checking, partly-met]
    keyboard:
      cases: [default, checking, partly-met]
    target-size:
      cases: [default, checking, partly-met]
    reflow:
      cases: [default, checking, partly-met]
    text-resize:
      cases: [default, checking, partly-met]
    text-spacing:
      cases: [default, checking, partly-met]
    text-contrast:
      cases: [default, checking, partly-met]
    focus-visible:
      cases: [default, checking, partly-met]
    forced-colours:
      cases: [default, checking, partly-met]
      regions: [check-mark]
      distinct:
        - [check-mark, unmet-mark]
    non-text-contrast:
      cases: [default, checking, partly-met]
      regions: [check-mark]
    colour-alone:
      cases: [partly-met]
      cues:
        partly-met: A check mark before a met requirement, and none before an unmet one.
      distinct:
        - [check-mark, unmet-mark]
    reduced-motion:
      cases: [default, checking, partly-met]
---

# Validation

A text field with a checklist that shows which requirements its value meets.
Use it through the `@pathableai/react` `Validation`: the package ships the
styles with the component, so no consumer applies its classes. The component
owns which requirements are met and how that is said, and the behaviour
specification `validation.feature` states how the checklist follows the field.

## When to use

- A value with rules a person can meet while typing, such as a new access
  code.

## States

<!-- examples -->

## Guarantees

The heading and the list of requirements sit in an informational alert box
above the field. Each requirement is an item of that list, which the heading
names, and the field controls that list and is described by its hint.

The component also keeps the following, beside the specified behaviour:

- Before the page hydrates, and without JavaScript, it is the field and a plain
  list of the requirements, with no state text and no status region.
- After hydration each requirement says in hidden text whether it is met, and a
  status region named by the heading is added (the `checking` state). A met
  requirement also has a check mark (the `partly-met` state).
- The status region is empty until the value first changes, and is written
  after typing pauses.
- It generates `aria-describedby`, `aria-controls` and the derived IDs, and
  drops any of those attributes passed to it.
- It owns the value, from `defaultValue`, or shows `value` and reports each
  change through `onValueChange`.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The requirements: their wording and patterns, and checking the value again
  where it is received, as the checklist does not stop a form from being sent.
- The heading level, through `headingLevel`, the heading, the label and the
  hint.
- The field's `id`, unique on the page.
- The contrast of anything it places around the component.
