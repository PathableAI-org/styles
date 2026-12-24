---
name: In-page navigation
slug: in-page-navigation
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A list of links to the sections of a long page, beside the content, with the section being read marked.
react:
  export: InPageNavigation
  props:
    - name: sections
      description: The page's sections in document order, as `{ id, label, subsection? }` objects. Each `id` is that of an element in the content, and `subsection` puts its link one level in.
    - name: heading
      description: The heading of the navigation, which also names it. The default is "On this page".
    - name: headingId
      description: The `id` of the heading, unique on the page and used as given. Missing or empty, the component generates one.
    - name: defaultCurrent
      description: The `id` of the section whose link is current at first, when the navigation holds its own state. Without it, the first section's link is current until the component mounts, then that of the section at the top of the viewport. Not with `current`.
    - name: current
      description: The `id` of the section whose link is current now, when your application holds the state. Not with `defaultCurrent`.
    - name: onCurrentChange
      description: Called with the section's `id` each time another link becomes current, in both modes.
    - name: children
      description: The page's content, rendered beside the navigation. It holds the elements the sections name.
    - name: className
      description: Utility classes added after the component classes on the root element.
    - name: ref
      description: A ref to the root element.
accessibility:
  regions:
    - id: default-current-bar
      fixture: default
      selector: 'a[href="#in-page-navigation-default-eligibility"]'
      pseudo: after
      hide: element
      widths: [1280]
    - id: nested-current-bar
      fixture: nested
      selector: 'a[href="#in-page-navigation-nested-eligibility"]'
      pseudo: after
      hide: element
      widths: [1280]
  families:
    name-role-state:
      cases: [default, nested]
    keyboard:
      cases: [default, nested]
    target-size:
      cases: [default, nested]
    reflow:
      cases: [default, nested]
    text-resize:
      cases: [default, nested]
    text-spacing:
      cases: [default, nested]
    text-contrast:
      cases: [default, nested]
    focus-visible:
      cases: [default, nested]
    forced-colours:
      cases: [default, nested]
      regions: [default-current-bar, nested-current-bar]
    non-text-contrast:
      cases: [default, nested]
      regions: [default-current-bar, nested-current-bar]
    colour-alone:
      not-applicable: The check compares two regions at both 1280 px and 375 px, and the navigation is not shown below the tablet width. The current link also has a bar along its left edge, which the non-text contrast claim measures.
    reduced-motion:
      cases: [default, nested]
---

# In-page navigation

A list of links to the sections of a long page, beside the content, with the
section being read marked. Use it through the `@pathableai/react`
`InPageNavigation`: the package ships the styles with the component, so no
consumer applies its classes. The component owns which link is current and the
attribute that says so, and the behaviour specification
`in-page-navigation.feature` states how a link is followed and becomes current.

## When to use

- A long page with several headed sections that a reader moves between.

## States

<!-- examples -->

## Guarantees

The link of the section being read has `aria-current="location"`, and following
a link moves focus to its section.

The component also keeps the following, beside the specified behaviour:

- It is a `nav` named by its heading, a level 2 heading that is not focusable,
  beside the content, with no `aside`.
- Each link is a fragment link to the `id` of its section. The links come from
  `sections`, so they render on the server with the page.
- It owns which link is current, from `defaultCurrent` (else the first section)
  when uncontrolled, or reports each change through `onCurrentChange` and shows
  `current` when controlled.
- When uncontrolled with no `defaultCurrent`, it makes current on mount the
  link of the section that scrolling would, so a page loaded at a fragment or
  with a restored scroll position marks that section.
- It generates `aria-current` and `aria-labelledby`, and drops either one
  passed to it.
- Following a link sets the page's fragment, scrolls the section to the top of
  the viewport at once and moves focus to it. An element with no `tabindex`
  is given `tabindex="-1"` so that it can take focus.
- Scrolling makes current the link of the last section at or above the top of
  the viewport, or the first link when none is.
- Below the tablet width the navigation is not shown; the content stays.
- Client code is only in the internal part that holds the navigation. The
  content renders on the server.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The content, its headings and their levels.
- The `id` of each section's element, unique on the page and matching
  `sections`, and `tabindex="-1"` on it.
- A `headingId` unique on the page, when you pass one.
- The link labels and the heading, in the page's language.
- Where the component sits in the page, such as inside `main`, and the surface
  behind the navigation.
- Another way to reach the sections below the tablet width, if readers need one.
- Analytics and persistence, through `onCurrentChange`.
