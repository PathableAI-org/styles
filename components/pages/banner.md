---
name: Banner
slug: banner
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A line at the top of a page that says it is an official PathAble website, with a button that shows how to tell.
react:
  export: Banner
  props:
    - name: guidanceId
      description: The `id` of the guidance panel, unique on the page and used as given. Missing or empty, the banner generates one.
    - name: sprite
      description: The URL the icon sprite is served from. The default is `/assets/img/sprite.svg`; your application serves the file.
    - name: defaultExpanded
      description: Whether the guidance is shown at first, when the banner holds its own state. Not with `expanded`.
    - name: expanded
      description: Whether the guidance is shown now, when your application holds the state. Not with `defaultExpanded`.
    - name: onExpandedChange
      description: Called with the new value each time the guidance is shown or hidden, in both modes.
    - name: className
      description: Utility classes added after the component classes on the `<section>`.
    - name: ref
      description: A ref to the `<section>` element.
accessibility:
  regions:
    - id: collapsed-chevron
      fixture: default
      selector: '.pathable-banner__button'
      pseudo: after
      widths: [1280]
    - id: expanded-chevron
      fixture: expanded
      selector: '.pathable-banner__button'
      pseudo: after
      widths: [1280]
    - id: collapsed-narrow-chevron
      fixture: default
      selector: '.pathable-banner__header-action'
      pseudo: after
      widths: [375]
    - id: expanded-narrow-close
      fixture: expanded
      selector: '.pathable-banner__button'
      pseudo: after
      inset: 16
      widths: [375]
  families:
    name-role-state:
      cases: [default, expanded]
    keyboard:
      cases: [default, expanded]
    target-size:
      cases: [default, expanded]
    reflow:
      cases: [default, expanded]
    text-resize:
      cases: [default, expanded]
    text-spacing:
      cases: [default, expanded]
    text-contrast:
      cases: [default, expanded]
    focus-visible:
      cases: [default, expanded]
    forced-colours:
      cases: [default, expanded]
      regions:
        [
          collapsed-chevron,
          expanded-chevron,
          collapsed-narrow-chevron,
          expanded-narrow-close,
        ]
      distinct:
        - [collapsed-chevron, expanded-chevron]
        - [collapsed-narrow-chevron, expanded-narrow-close]
    non-text-contrast:
      cases: [default, expanded]
      regions:
        [
          collapsed-chevron,
          expanded-chevron,
          collapsed-narrow-chevron,
          expanded-narrow-close,
        ]
    colour-alone:
      cases: [default, expanded]
      cues:
        default: A chevron pointing down after the action.
        expanded: A chevron pointing up after the button, or a close mark below the tablet width.
      distinct:
        - [collapsed-chevron, expanded-chevron]
        - [collapsed-narrow-chevron, expanded-narrow-close]
    reduced-motion:
      cases: [default, expanded]
---

# Banner

A line at the top of a page that says it is an official PathAble website, with a
button that shows how to tell. Use it through the `@pathableai/react` `Banner`:
the package ships the styles with the component, so no consumer applies its
classes. The banner owns whether the guidance is shown and the attributes that
say so, and the behaviour specification `banner.feature` states how it is shown
and hidden.

## When to use

- At the top of every page of an official PathAble website, once.

## States

<!-- examples -->

## Guarantees

The button controls the guidance panel and its `aria-expanded` value says
whether the panel is shown.

The banner also keeps the following, beside the specified behaviour:

- It is a `section` named "Official PathAble website". The header's line of
  text is hidden from assistive technology, and the button's name is
  "Here’s how you know".
- It owns whether the guidance is shown, from `defaultExpanded` when
  uncontrolled, or reports each change through `onExpandedChange` and shows
  `expanded` when controlled.
- It generates `aria-expanded`, `aria-controls`, `hidden`, the panel's `id`
  when you give none, and its name, and drops `aria-expanded`,
  `aria-controls`, `hidden`, `aria-label`, `aria-labelledby` and children
  passed to it.
- Enter and Space activate the native button. It moves no focus.
- Client code is only in the internal part that holds the button and the
  panel's visibility. The text and the guidance render on the server.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- Where the banner sits: once, before the page's header.
- Serving the icon sprite, at `/assets/img/sprite.svg` or the URL passed as
  `sprite`.
- A `guidanceId` unique on the page, when you pass one.
- Analytics and persistence, through `onExpandedChange`.
