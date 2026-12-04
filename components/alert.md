---
name: Alert
slug: alert
kind: static
summary: A block-level message with a coloured left bar, an optional status icon, an optional heading and a short text, for information that belongs to the content around it.
styles-class: pathable-alert
variants:
  - axis: status
    default: info
    default-modifier: true
    values:
      - value: info
        description: Helpful context or a schedule change
        styles: none
        react:
          prop: status
          value: info
      - value: success
        description: A confirmed change or a finished task
        styles: pathable-alert--success
        react:
          prop: status
          value: success
      - value: warning
        description: Something that needs attention soon
        styles: pathable-alert--warning
        react:
          prop: status
          value: warning
      - value: error
        description: A failed action or a problem that blocks the reader
        styles: pathable-alert--error
        react:
          prop: status
          value: error
      - value: emergency
        description: Urgent news that affects service
        styles: pathable-alert--emergency
        react:
          prop: status
          value: emergency
  - axis: size
    default: default
    values:
      - value: default
        description: 16 px vertical padding and a 32 px icon
        styles: none
        react:
          prop: size
          value: default
      - value: slim
        description: 8 px vertical padding and a 24 px icon, for one-line messages
        styles: pathable-alert--slim
        react:
          prop: size
          value: slim
  - axis: icon
    default: default
    values:
      - value: default
        description: The status icon shows
        styles: none
        react:
          prop: icon
          value: default
      - value: no-icon
        description: The icon is hidden and the text uses the full width
        styles: pathable-alert--no-icon
        react:
          prop: icon
          value: no-icon
react:
  export: Alert
  props:
    - name: as
      description: The element the alert renders as, `div` or `section`. Defaults to `div`, which carries no sectioning semantics; use `section` with an `aria-label` for a named region.
    - name: heading
      description: The heading above the message. Optional; give `headingLevel` with it.
    - name: headingLevel
      description: The heading level, `2` to `6`. Required with a heading and not allowed without one; choose the level that fits the page outline.
    - name: children
      description: The message, rendered in a paragraph inside the body. Required.
    - name: bodyClassName
      description: Utility classes on the body.
    - name: headingClassName
      description: Utility classes on the heading. Only with a heading.
    - name: textClassName
      description: Utility classes on the paragraph that holds the message.
    - name: ref
      description: A ref to the root element.
accessibility:
  regions:
    - id: info-icon
      fixture: info
      selector: '.pathable-alert__body'
      pseudo: before
    - id: warning-icon
      fixture: warning
      selector: '.pathable-alert__body'
      pseudo: before
    - id: error-icon
      fixture: error
      selector: '.pathable-alert__body'
      pseudo: before
    - id: success-icon
      fixture: success
      selector: '.pathable-alert__body'
      pseudo: before
    - id: emergency-icon
      fixture: emergency
      selector: '.pathable-alert__body'
      pseudo: before
    - id: default-icon
      fixture: default-status
      selector: '.pathable-alert__body'
      pseudo: before
    - id: no-heading-icon
      fixture: no-heading
      selector: '.pathable-alert__body'
      pseudo: before
    - id: dark-icon
      fixture: on-dark-background
      selector: '.pathable-alert__body'
      pseudo: before
    - id: slim-icon
      fixture: slim
      selector: '.pathable-alert__body'
      pseudo: before
    - id: info-bar
      fixture: info
      selector: '.pathable-alert'
    - id: warning-bar
      fixture: warning
      selector: '.pathable-alert'
    - id: error-bar
      fixture: error
      selector: '.pathable-alert'
    - id: success-bar
      fixture: success
      selector: '.pathable-alert'
    - id: emergency-bar
      fixture: emergency
      selector: '.pathable-alert'
    - id: no-icon-alert
      fixture: no-icon
      selector: '.pathable-alert'
    - id: info-alert
      fixture: info
      selector: '.pathable-alert'
  families:
    text-contrast:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    non-text-contrast:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
      regions:
        [
          info-icon,
          warning-icon,
          error-icon,
          success-icon,
          emergency-icon,
          default-icon,
          no-heading-icon,
          dark-icon,
          slim-icon,
        ]
    colour-alone:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
      cues:
        default-status: The info icon beside the heading, which opens with "Information:".
        emergency: The error icon beside the heading, which opens with the alert type.
        error: The error icon beside the heading, which opens with "Error:".
        info: The info icon beside the heading, which opens with "Information:".
        no-heading: The warning icon and a bold "Warning:" lead-in in the text.
        no-icon: A bold "Information:" lead-in in the text, since the icon is hidden.
        on-dark-background: The info icon beside the heading, which opens with "Information:".
        slim: The info icon and a bold "Information:" lead-in in the text.
        success: The check icon beside the heading, which opens with "Success:".
        warning: The warning icon beside the heading, which opens with "Warning:".
      distinct:
        - [info-icon, warning-icon, error-icon, success-icon, emergency-icon]
        - [default-icon, warning-icon]
        - [no-heading-icon, info-icon]
        - [dark-icon, error-icon]
        - [slim-icon, warning-icon]
        - [no-icon-alert, info-alert]
    focus-visible:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    keyboard:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    name-role-state:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    target-size:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    reflow:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    text-resize:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    text-spacing:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
    forced-colours:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
      regions:
        [
          info-icon,
          warning-icon,
          error-icon,
          success-icon,
          emergency-icon,
          default-icon,
          no-heading-icon,
          dark-icon,
          slim-icon,
          info-bar,
          warning-bar,
          error-bar,
          success-bar,
          emergency-bar,
          no-icon-alert,
          info-alert,
        ]
    reduced-motion:
      cases:
        [
          default-status,
          emergency,
          error,
          info,
          no-heading,
          no-icon,
          on-dark-background,
          slim,
          success,
          warning,
        ]
guarantees:
  - id: surface-and-bar
    claim: An alert has a status surface and an 8 px bar on its left edge in the status colour, and fills the width of its container.
  - id: body-padding
    claim: The body has 16 px of padding above and below and 20 px at the sides, and the alert fills the width of its container.
  - id: stacked-spacing
    claim: An alert that follows another element in the same parent has a 16 px top margin.
  - id: status-icon
    claim: The alert shows a 32 px icon at the top left of the body, the body is at least 53 px tall, and the heading and text are indented 40 px so they clear the icon.
  - id: info-colours
    claim: The info alert has a pale blue background (#edf5fd), a blue bar (#4899e8) and dark blue text (#00365c).
  - id: emergency-colours
    claim: 'The emergency alert has a #9c3d10 background and bar, white text and a white icon.'
  - id: slim
    claim: The slim alert has 8 px of padding above and below, a 24 px icon and 32 px of indent for the text, and no minimum height.
  - id: status-fill
    claim: 'The success, warning and error alerts fill the whole alert, body included, with the status background (#1cae96, #f5a623, #dc3545) and set their text in the status text colour (#001a33, #001a33, #ffffff), so every pairing has at least 4.5:1 contrast.'
  - id: heading-text-type
    claim: The heading is set at 1.5rem (the lg size, 24 px at a 16 px root) with a 8 px bottom margin and no top margin, and the text has no vertical margin, from the heading and text classes themselves.
  - id: link-colour
    claim: A link inside an alert is set in a colour that has at least 4.5:1 contrast on that alert's background.
  - id: no-icon
    claim: With the no-icon modifier the icon is hidden, the body has no minimum height and the heading and text have no indent.
  - id: focus-ring
    claim: A focus outline inside an alert has at least 3:1 contrast on that alert's surface; on the info alert it is PathAble Blue (#00365c).
  - id: long-words
    claim: A word too long for the body, such as a heading word under browser text zoom on a narrow screen, wraps inside the alert instead of running out of it.
  - id: forced-colors
    claim: In forced-colours mode the status icon is drawn in the forced text colour, so it still shows next to the heading and text.
---

# Alert

<!-- package: styles -->

A block-level message with a coloured left bar, an optional status icon, an
optional heading and a short text, for information that belongs to the content
around it. Put the class on a `<div>`, or a `<section>` for a named region,
that holds one `pathable-alert__body`. It adds no role, no live region and no
dismiss control; the role comes from how the alert is announced, as set out
under Announcing an alert.

<!-- /package -->

<!-- package: react -->

A block-level message with a coloured left bar, an optional status icon, an
optional heading and a short text, for information that belongs to the content
around it. `Alert` renders a `<div>`, or a `<section>` with `as="section"` for a
named region, around one body. It adds no role, no live region and no dismiss
control; pass `role` as set out under Announcing an alert.

<!-- /package -->

## When to use

- Feedback about the content next to it: a saved plan, a failed booking, a
  missing document, a benefits deadline.
- A short notice at the top of a form or a panel that tells the reader what to
  fix or what changed.

Use something else when:

- the message applies to the whole site and sits above the header: use
  `pathable-site-alert`;
- the message is about one form field: use `pathable-error-message`;
- the message is a longer explanation with actions: use the page content and
  `pathable-button` instead of an alert.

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

<!-- example: info -->

## States

Each state is complete markup for one use of the alert. Copy the one closest to
what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class from each axis to `pathable-alert`.

<!-- /package -->

<!-- package: react -->

Pass at most one value of each of the `status`, `size` and `icon` props; each
adds its modifier class.

<!-- /package -->

<!-- variants -->

<!-- package: styles -->

An alert with no status modifier is the info alert, as the default-status
example shows; the other info examples also carry `pathable-alert--info`,
which gives the same look. An alert with no heading needs no modifier: leave the heading out.

<!-- /package -->

<!-- package: react -->

An alert with no `status` is the info alert, as the default-status example
shows; `status="info"` adds `pathable-alert--info`, which gives the same look.
An alert with no heading needs no prop: leave `heading` and `headingLevel` out.

<!-- /package -->

- Success: Intelligent Jade, #1cae96, with #001a33 text.
- Warning: Amber, #f5a623, with #001a33 text.
- Error: Danger, #dc3545, with white, #ffffff, text.
- Focus ring on success, warning and error: #001a33 on all three, which is
  also the text colour on success and warning.
- Focus ring on emergency: White, #ffffff, the text colour of the alert.
- Focus ring on info alerts: PathAble Blue, #00365c.

The info and emergency colours are fixed when the package is built and are
named on [tokens-color.md](tokens-color.md). The pixel figures on this page
assume a 16 px root font size.

## Announcing an alert

An alert is one of three kinds, by how a screen reader meets it:

- A static named region: the alert is in the page when it loads. Make it a
  `<section>` with an `aria-label`, so it is a region landmark with a name.
- An advisory alert: the application adds it after load for news that can
  wait, such as a saved change. Give it `role="status"`, which is read when
  the reader is next idle.
- An urgent alert: the application adds it after load for news the reader
  must hear now, such as a failed save or an emergency. Give it
  `role="alert"`, which interrupts what is being read.

Put the alert type in the opening words of the heading, or of the message
when there is no heading, such as "Warning: benefits recertification due
soon". Colour and the icon are never the only cue.

## Composition

<!-- package: styles -->

- `pathable-alert__body`: required, the only child of `pathable-alert`. It
  carries the padding, the icon and the indent of its children.
- `pathable-alert__heading`: optional, a heading element such as an `<h3>`
  inside the body. Choose the level that fits the page outline.
- `pathable-alert__text`: the message, a `<p>` inside the body. Put a
  `pathable-link` in it for a next step.
- The body may hold a `<ul>` with `pathable-list` after the text for a list of
  things to fix.
- The status icon is drawn by the stylesheet next to the body; do not add an
  icon element. The `no-icon` alert has none.
- Alerts that follow each other in one parent are 16 px apart.
- An alert can sit inside `pathable-dark-background`. It keeps its own
  surface, text and link colours there.

<!-- /package -->

<!-- package: react -->

- `Alert` always renders `pathable-alert__body`, the only child of the alert.
- `heading` is optional and renders a heading element inside the body; give
  `headingLevel` with it, a level that fits the page outline.
- `children` is the message, rendered in a `<p>` with `pathable-alert__text`.
  Put a `Link` in it for a next step.
- A list after the text is not offered yet.
- The status icon is drawn by the stylesheet next to the body; do not add an
  icon element. The `no-icon` alert has none.
- Alerts that follow each other in one parent are 16 px apart.
- An alert can sit inside the `pathable-dark-background` container. It keeps its own
  surface, text and link colours there.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The role, as set out under Announcing an alert. Do not put a live role on
  every alert: use `role="alert"` only for urgent news.
- The heading level, and whether there is a heading at all.
- The words. Say what happened and what to do; status is never carried by the
  colour or icon alone.
- Showing and removing the alert, and any dismiss control.
- Serving the status icons at the path the stylesheet expects.
- Not putting personal details in an alert that is announced or shown to
  people who should not see them.

<!-- /package -->

<!-- package: react -->

- The role, as set out under Announcing an alert. Do not put a live role on
  every alert: use `role="alert"` only for urgent news.
- The `headingLevel`, and whether there is a `heading` at all.
- The words. Say what happened and what to do; status is never carried by the
  colour or icon alone.
- Showing and removing the alert, and any dismiss control.
- Serving the status icons at the path the stylesheet expects.
- Not putting personal details in an alert that is announced or shown to
  people who should not see them.

<!-- /package -->
