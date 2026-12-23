---
name: Site alert
slug: site-alert
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A full-width banner under the site header that carries an info or emergency message for the whole site.
styles-class: pathable-site-alert
variants:
  - axis: status
    default: info
    default-modifier: true
    values:
      - value: info
        description: A planned change or helpful news for the whole site
        styles: none
        react:
          prop: status
          value: info
      - value: emergency
        description: An outage or closure that needs attention now
        styles: pathable-site-alert--emergency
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
        description: 8 px vertical padding and a 24 px icon, for one line
        styles: pathable-site-alert--slim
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
        styles: pathable-site-alert--no-icon
        react:
          prop: icon
          value: no-icon
  - axis: heading
    default: default
    values:
      - value: default
        description: A heading above the message
        styles: none
        react:
          prop: headingVariant
          value: default
      - value: no-heading
        description: A bold lead-in in the message and no heading
        styles: pathable-site-alert--no-heading
        react:
          prop: headingVariant
          value: no-heading
react:
  export: SiteAlert
  props:
    - name: aria-label
      description: The landmark name of the section. Required; set it to "Site alert" or a more specific name, unique on the page.
    - name: list
      description: Several short messages, normally a `List`, rendered in the body instead of the paragraph. Use it or `children`, not both.
    - name: children
      description: The message, rendered in a paragraph inside the body. Required unless `list` is given.
    - name: heading
      description: The heading above the message. Optional; give `headingLevel` with it and not with `headingVariant="no-heading"`.
    - name: headingLevel
      description: The heading level, `2` to `6`. Required with a heading and not allowed without one; choose the level that fits the page outline.
    - name: alertClassName
      description: Utility classes on the nested alert.
    - name: bodyClassName
      description: Utility classes on the body.
    - name: headingClassName
      description: Utility classes on the heading. Only with a heading.
    - name: textClassName
      description: Utility classes on the paragraph that holds the message. Not with `list`.
    - name: ref
      description: A ref to the section.
accessibility:
  regions:
    - id: default-status-icon
      fixture: default-status
      selector: '.pathable-alert__body'
      pseudo: before
    - id: emergency-icon
      fixture: emergency
      selector: '.pathable-alert__body'
      pseudo: before
    - id: info-icon
      fixture: info
      selector: '.pathable-alert__body'
      pseudo: before
    - id: list-icon
      fixture: list
      selector: '.pathable-alert__body'
      pseudo: before
    - id: no-heading-icon
      fixture: no-heading
      selector: '.pathable-alert__body'
      pseudo: before
    - id: slim-icon
      fixture: slim
      selector: '.pathable-alert__body'
      pseudo: before
  families:
    text-contrast:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    non-text-contrast:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
      regions:
        [
          default-status-icon,
          emergency-icon,
          info-icon,
          list-icon,
          no-heading-icon,
          slim-icon,
        ]
    colour-alone:
      not-applicable: The site alert shows no state. Its status is a variant, whose urgency the words carry, as The consumer owns sets out.
    focus-visible:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    keyboard:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    name-role-state:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    target-size:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    reflow:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    text-resize:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    text-spacing:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
    forced-colours:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
      regions:
        [
          default-status-icon,
          emergency-icon,
          info-icon,
          list-icon,
          no-heading-icon,
          slim-icon,
        ]
    reduced-motion:
      cases: [default-status, emergency, info, list, no-heading, no-icon, slim]
guarantees:
  - id: body-font
    claim: The site alert is a block that fills the width of its container and sets its text in the PathAble body font.
  - id: nested-alert-surface
    claim: 'The nested alert inside the site alert shows the status surface (pale blue #edf5fd with a #4899e8 bar for info, #9c3d10 for emergency), the status icon and the status text colour.'
  - id: content-width
    claim: The nested body is at most 1024 px wide with 20 px of side padding; from a viewport 1024 px wide it is centred with 28 px of side padding so its content lines up with the site margins.
  - id: status-icon
    claim: The info and emergency site alerts show a 32 px icon at the top left of the nested body, and the heading and text are indented 40 px.
  - id: slim
    claim: The slim site alert has 8 px of padding above and below, a 24 px icon and a 32 px indent for the text.
  - id: no-icon
    claim: With the no-icon modifier the icon is hidden and the heading and text have no indent.
  - id: no-heading
    claim: With the no-heading modifier the nested body has no heading and its text starts with a bold lead-in; the icon, padding and indent are those of a site alert with a heading.
  - id: no-warning-status
    claim: There are no success, warning or error site alerts; only info and emergency have a status surface.
---

# Site alert

<!-- package: styles -->

A full-width banner under the site header that carries an info or emergency
message for the whole site. Put the class on a `<section>` with an
`aria-label`, directly below the site header and above the page content, and
put one `pathable-alert` inside it. The banner adds no role, no live region
and no dismiss control, and it is not part of this component to add one.

<!-- /package -->

<!-- package: react -->

A full-width banner under the site header that carries an info or emergency
message for the whole site. `SiteAlert` renders a `<section>` and needs an
`aria-label`; place it directly below the site header and above the page
content. It renders one nested alert inside. The banner adds no role, no live
region and no dismiss control, and it is not part of this component to add one.

<!-- /package -->

## When to use

- A planned outage, a closure or an urgent notice that every user of the
  application needs to see on every page.
- A short change notice that lasts a few days and then goes away.

Use something else when:

- the message is about one panel or form: use `pathable-alert`;
- the message needs a success, warning or error look: use `pathable-alert`;
  the site alert has info and emergency only;
- the notice must be dismissed or remembered per user: the application builds
  that; no script ships with this component.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The CSS comes from the root stylesheet `@pathableai/react/styles.css`; no
JavaScript is needed.

<!-- /package -->

<!-- css-files -->

<!-- example: info -->

## States

Each state is complete markup for one use of the site alert. Copy the one
closest to what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class from each axis to `pathable-site-alert`. The
status is set on the site alert, not on the nested `pathable-alert`.

<!-- /package -->

<!-- package: react -->

Pass at most one value of each of the `status`, `size`, `icon` and
`headingVariant` props; each adds its modifier class to the site alert. The
status is set on the site alert, not on the nested alert.

<!-- /package -->

<!-- variants -->

<!-- package: styles -->

A site alert with no status modifier is the info site alert, as the
default-status example shows; the other info examples also carry
`pathable-site-alert--info`, which gives the same look.

<!-- /package -->

<!-- package: react -->

A site alert with no `status` is the info site alert, as the default-status
example shows; `status="info"` adds `pathable-site-alert--info`, which gives
the same look.

<!-- /package -->

The body font is Nunito. The pixel figures on this page assume a 16 px root font
size.

## Urgency

A site alert that is in the page when it loads needs no role. One the
application adds after load has an urgency, set on the `<section>`:

- `role="status"` for news that can wait, such as a planned maintenance
  window. A screen reader reads it when it is next idle.
- `role="alert"` for news that the reader must hear now, such as an outage. A
  screen reader interrupts to read it.

Show one site alert at a time. Several stacked site alerts bury the message
that matters: put several short messages in one site alert, as a list inside
the body, as in the list state.

## Composition

<!-- package: styles -->

- `pathable-alert`: required, the only child of the section. The status look
  of the banner is drawn on this nested element, so it must be present. Give
  it no status modifier; the status comes from the site alert's modifier.
- `pathable-alert__body`: required, the only child of the nested alert. It
  carries the padding, the icon and the indent.
- `pathable-alert__heading`: an `<h3>` inside the body; leave it out with the
  no-heading modifier.
- `pathable-alert__text`: the message, a `<p>` inside the body. Start it with
  a `<strong>` lead-in with the no-heading modifier. Put a `pathable-link` in it
  for a next step. It may also carry `pathable-paragraph`, which takes the
  site alert's text colour and limits the line length to the paragraph measure,
  about 68 characters, and adds a 1em space before what follows it, as the
  emergency example shows.
- The body may hold a `<ul>` with `pathable-list` instead of the text for
  several short messages.

<!-- /package -->

<!-- package: react -->

- `SiteAlert` always renders the nested `pathable-alert`, the only child of the
  section, with no status modifier; the status comes from `status`. It also
  renders `pathable-alert__body`, the only child of the nested alert.
- `heading` is optional and renders a heading element inside the body; give
  `headingLevel` with it. Leave both out with `headingVariant="no-heading"`.
- `children` is the message, rendered in a `<p>` with `pathable-alert__text`.
  Start it with a `<strong>` lead-in with `headingVariant="no-heading"`. Put a
  `Link` in it for a next step. `textClassName="pathable-paragraph"` makes the
  message a paragraph too; it takes the site alert's text colour and limits the
  line length to the paragraph measure, about 68 characters, as the emergency
  example shows.
- Pass `list`, normally a `List`, instead of `children` for several short
  messages; it renders in the body in place of the paragraph.

<!-- /package -->

Inside `pathable-dark-background`, a site alert is a light surface (it renders a `pathable-alert`), so its text and links keep the colours they have outside the container, while text and links directly on the dark surface are white and pale.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The landmark name. The `aria-label` on the section is required; set it to
  "Site alert" or a more specific name, and keep it unique when more than one
  site alert is on the page.
- Placing the banner below the header, above the page content, and on every
  page that needs it.
- The role, as set out under Urgency.
- The heading level.
- Removing the banner when it no longer applies, and any dismiss control or
  memory of it; no script ships with this component.
- Serving the status icons at the path the stylesheet expects.
- The words. Say what is affected, when it ends and what to do now. The
  urgency is never carried by the colour or icon alone: the no-icon site alert
  shows it only by colour.
- Anything else put in the body, such as a button, and its contrast on the
  site alert's surface: the accessibility claims cover the heading, the text,
  a link in the text, a list and the status icon, as the examples show them.
- The surface around the banner. The claims hold on the white page surface the
  examples use; the site alert's own surface, bar and text colours do not
  depend on it.

<!-- /package -->

<!-- package: react -->

- The landmark name. The `aria-label` on the section is required; set it to
  "Site alert" or a more specific name, and keep it unique when more than one
  site alert is on the page.
- Placing the banner below the header, above the page content, and on every
  page that needs it.
- The role, as set out under Urgency; pass it as `role`.
- The `headingLevel`.
- Removing the banner when it no longer applies, and any dismiss control or
  memory of it; no script ships with this component.
- Serving the status icons at the path the stylesheet expects.
- The words. Say what is affected, when it ends and what to do now. The
  urgency is never carried by the colour or icon alone: the no-icon site alert
  shows it only by colour.
- Anything else put in the message besides text and a `Link`, and its
  contrast on the site alert's surface: the accessibility claims cover the
  heading, the text, a link in the text, a list and the status icon, as the
  examples show them.
- The surface around the banner. The claims hold on the white page surface the
  examples use; the site alert's own surface, bar and text colours do not
  depend on it.

<!-- /package -->
