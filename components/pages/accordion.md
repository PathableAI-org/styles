---
name: Accordion
slug: accordion
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A heading with a button that shows or hides a panel of content.
variants:
  - axis: border
    default: none
    values:
      - value: none
        description: Panels without a border
        styles: none
        react:
          prop: bordered
          value: 'false'
      - value: bordered
        description: A border around each panel
        styles: pathable-accordion--bordered
        react:
          prop: bordered
          value: 'true'
react:
  export: Accordion
  props:
    - name: headingLevel
      description: The level of every section heading, `2` to `6`. Required, with no default; choose the level that fits the page outline.
    - name: multiple
      description: Lets several sections be expanded at once. Omitted, opening a section closes the others.
    - name: defaultExpanded
      description: The sections expanded at first, when the accordion holds its own state. One section `id` or `null` in a single-open accordion, a list of `id` values when `multiple` is set. Not with `expanded`.
    - name: expanded
      description: The sections expanded now, when your application holds the state. One section `id` or `null` in a single-open accordion, a list of `id` values when `multiple` is set. Not with `defaultExpanded`.
    - name: onExpandedChange
      description: Called with the new value, in the same shape as `expanded`, each time a section is expanded or collapsed, in both modes.
    - name: className
      description: Utility classes added after the component classes on the wrapper.
    - name: children
      description: The sections, each an `AccordionItem`.
    - name: ref
      description: A ref to the wrapper element.
  additional-exports:
    - export: AccordionItem
      props:
        - name: id
          description: The section's `id`, unique on the page. It is the panel's `id`, the value the button controls and the value the state props use.
        - name: heading
          description: The heading text, shown in the button.
        - name: children
          description: The panel content.
accessibility:
  regions:
    - id: expanded-icon
      fixture: default
      selector: '[aria-controls="accordion-default-eligibility"]'
      pseudo: after
    - id: collapsed-icon
      fixture: default
      selector: '[aria-controls="accordion-default-documents"]'
      pseudo: after
    - id: expanded-mark
      fixture: default
      selector: '[aria-controls="accordion-default-eligibility"]'
      pseudo: before
    - id: collapsed-mark
      fixture: default
      selector: '[aria-controls="accordion-default-documents"]'
      pseudo: before
  families:
    name-role-state:
      cases: [default, all-collapsed, multiple-open, bordered]
    keyboard:
      cases: [default, all-collapsed, multiple-open, bordered]
    target-size:
      cases: [default, all-collapsed, multiple-open, bordered]
    reflow:
      cases: [default, all-collapsed, multiple-open, bordered]
    text-resize:
      cases: [default, all-collapsed, multiple-open, bordered]
    text-spacing:
      cases: [default, all-collapsed, multiple-open, bordered]
    text-contrast:
      cases: [default, all-collapsed, multiple-open, bordered]
    focus-visible:
      cases: [default, all-collapsed, multiple-open, bordered]
    forced-colours:
      cases: [default]
      regions: [expanded-mark, collapsed-mark]
      distinct:
        - [expanded-mark, collapsed-mark]
    non-text-contrast:
      cases: [default]
      regions: [expanded-icon, collapsed-icon]
    colour-alone:
      cases: [default]
      cues:
        default: A minus icon on an expanded section and a plus icon on a collapsed one.
      distinct:
        - [expanded-icon, collapsed-icon]
    reduced-motion:
      cases: [default, all-collapsed, multiple-open, bordered]
---

# Accordion

A heading with a button that shows or hides a panel of content. Use it through
the `@pathableai/react` `Accordion`: the package ships the styles with the
component, so no consumer applies its classes. The accordion owns which
sections are expanded and the attributes that say so, and the behaviour
specification `accordion.feature` states how a section opens and closes.

## When to use

- Content that a reader may skip, grouped under short headings.

## Variants

<!-- variants -->

## States

<!-- examples -->

## Guarantees

The button controls the panel and its `aria-expanded` value says whether the
panel is shown.

The accordion also keeps the following, beside the specified behaviour:

- It owns the expanded state, from `defaultExpanded` when uncontrolled, or
  reports each change through `onExpandedChange` and shows `expanded` when
  controlled.
- It generates `aria-expanded`, `aria-controls`, `hidden` and the panel IDs,
  and drops any of those attributes passed to it.
- A single-open accordion closes the other sections when one opens, and may
  have every section collapsed. A multiple-open one keeps the others.
- Enter and Space activate the native button. It moves no focus: the focus
  stays on the button, and no arrow key, Home or End moves between buttons.
- Client code is only in `Accordion` and the two internal parts of
  `AccordionItem` (the button and the panel). An `AccordionItem` is a server
  component: its heading and panel content render on the server, so a panel
  may hold a server component.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The heading level, through `headingLevel`, and the heading and panel
  content.
- The `id` of each `AccordionItem`, unique on the page.
- Opening a section from the URL or saved state, through `defaultExpanded` or
  controlled mode.
- Scrolling, analytics and persistence, through `onExpandedChange`.
