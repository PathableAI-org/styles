---
name: Accordion
slug: accordion
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
summary: A heading with a button that shows or hides a panel of content.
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

A heading with a button that shows or hides a panel of content. The styles
here cover how an accordion looks. Which sections are open, and the keyboard
and pointer behaviour that opens and closes them, are the behaviour the
`<!-- behaviour -->` marker below stands for, specified in `accordion.feature`.

## When to use

- Content that a reader may skip, grouped under short headings.

## Guarantees

The button controls the panel and its `aria-expanded` value says whether the
panel is shown.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The heading level, the text and the panel content.
