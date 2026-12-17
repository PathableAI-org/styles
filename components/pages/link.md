---
name: Link
slug: link
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A text link in the PathAble link colour, underlined, with an optional icon and hidden label for links that leave the site.
styles-class: pathable-link
variants:
  - axis: destination
    default: internal
    values:
      - value: internal
        description: A link within the application
        styles: none
        react:
          prop: destination
          value: internal
      - value: external
        description: A link to another website, with an icon and hidden label
        styles: pathable-link--external
        react:
          prop: destination
          value: external
  - axis: background
    default: light
    values:
      - value: light
        description: A link on a light surface
        styles: none
        react:
          prop: background
          value: light
      - value: alt
        description: 'An external link on a dark background, with `pathable-link--external`'
        styles: pathable-link--alt
        react:
          prop: background
          value: alt
accessibility:
  regions:
    - id: external-icon
      fixture: external
      selector: '.pathable-link--external'
      pseudo: after
      hide: image
    - id: new-tab-icon
      fixture: external-new-tab
      selector: '.pathable-link--external'
      pseudo: after
      hide: image
    - id: dark-external-icon
      fixture: dark-background
      selector: '.pathable-link--external'
      pseudo: after
      hide: image
  families:
    text-contrast:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    non-text-contrast:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
      regions: [external-icon, new-tab-icon, dark-external-icon]
    colour-alone:
      not-applicable: The link shows no state by colour alone. A visited link keeps the colour of an unvisited link on every surface, and a link is told from the text around it by its underline at rest, hovered, pressed and focused.
    focus-visible:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    keyboard:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    name-role-state:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    target-size:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    reflow:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    text-resize:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    text-spacing:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
    forced-colours:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
      regions: [external-icon, new-tab-icon, dark-external-icon]
    reduced-motion:
      cases:
        [
          default,
          external,
          external-new-tab,
          dark-background,
          dark-background-light-surface,
        ]
react:
  export: Link
  props:
    - name: children
      description: The link text.
    - name: ref
      description: A ref to the anchor element.
guarantees:
  - id: link-colour
    claim: 'A link, visited or not, is underlined and takes the colour Tech Teal, #015a76.'
  - id: hover-active-colour
    claim: A hovered link takes the PathAble primary colour, and a pressed link the darker primary colour, including a link that has been visited.
  - id: focus-ring
    claim: "A focused link draws its outline in the surface's focus ring colour when the surface sets one, otherwise in Bright Blue Brooks, #4899e8."
  - id: external-icon
    claim: An external link shows a launch icon after its text, drawn in the text colour.
  - id: external-label
    claim: An external link has a visually hidden label "External." before its text, or "External, opens in a new tab." when it has target="_blank". The labels are English whatever the page language.
  - id: nested-light-colour
    claim: 'On a light surface nested in a dark background (the bg-white utility, the card container, summary box, table cells, breadcrumb and pagination), a link, visited or not, takes the colours it has outside the dark background, Tech Teal, #015a76; hovered and pressed as in hover-active-colour.'
  - id: dark-colour
    claim: 'On a dark background, outside a light surface nested in it, a link, visited or not, takes the reverse link colour, #eef0f4, not the PathAble link colour.'
  - id: alt-external
    claim: With pathable-link--alt, an external link on a dark background has an external icon with enough contrast.
---

# Link

A text link in the PathAble link colour, underlined, with an optional icon and
hidden label for links that leave the site. Put the class on an `<a>` inside
text. It adds no role and no behaviour.

## When to use

- A link to another page, a record or a document inside running text or a list.
- A link to another website, with the external modifier, so that the icon and the
  hidden label tell every reader it leaves the application.

Use something else when:

- the control performs an action, such as saving or submitting: use
  `pathable-button`;
- the link is a navigation item in a menu or a step list: use the navigation
  component for that menu.

Links on a dark container belong on `pathable-dark-background`. A link on a
light surface nested in it, such as a card, an alert or a `bg-white` block,
takes the colours it has outside the container: the nearest container decides.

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

Each state is complete markup for one use of the link. Copy the one closest to
what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add the external modifier to `pathable-link` for a link to another website. The
alt modifier belongs on an external link on a dark background.

<!-- /package -->

<!-- package: react -->

Set `destination="external"` for a link to another website. Set
`background="alt"` for an external link on a dark background; the types refuse
`background="alt"` without `destination="external"`.

<!-- /package -->

<!-- variants -->

<!-- package: styles -->

A visited link needs no class. Combine the alt modifier with the external
modifier.

<!-- /package -->

<!-- package: react -->

A visited link needs no class.

<!-- /package -->

The link and visited colour is Tech Teal, #015a76, named on
[tokens-color.md](tokens-color.md). The focus outline is Bright Blue Brooks, #4899e8,
or the surface's focus ring colour on a surface. The hover and pressed
colours are fixed when the package is built.

## Composition

<!-- package: styles -->

- `pathable-link`: on an `<a>` with a real `href`, inside a sentence or a list
  item.
- `pathable-link--external`: adds the icon and the hidden label. Pair it with
  `rel="noreferrer"`. Add `target="_blank"` only when the link must open a new
  tab; the hidden label then says so.
- `pathable-link--alt`: with `pathable-link--external`, gives the external icon
  enough contrast on a dark background; see `alt-external`.
- On a dark container, put the link inside `pathable-dark-background`.

<!-- /package -->

<!-- package: react -->

- Link renders an `<a>` with `pathable-link`. Pass a real `href`, and put it
  inside a sentence or a list item.
- `destination="external"` adds the icon and the hidden label. Pair it with
  `rel="noreferrer"`. Add `target="_blank"` only when the link must open a new
  tab; the hidden label then says so. Link generates no text and sets no
  `rel` or `target`.
- `background="alt"`, with `destination="external"`, gives the external icon
  enough contrast on a dark background; see `alt-external`.
- On a dark container, put the link inside an element with
  `className="pathable-dark-background"`.
- Other anchor attributes and `className` pass through; `className` is added
  after the component classes.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page.

The icon and the hidden label are drawn by the stylesheet, so they are not in
the markup and they are not in the page language.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Whether the link leaves the site, and so whether to add the external modifier.
- Link text that makes sense out of context, and unique text or a hidden suffix
  when several links on a page would otherwise share a name.
- A real `href` on every link; use a button for an action.
- `rel="noreferrer"` on external links, and `target="_blank"` only where it is
  needed.
- A translated hidden label on pages that are not in English, since the
  stylesheet's labels are English.
- The accessibility claims hold on the white page surface, on
  `pathable-dark-background` and on a `bg-white` surface nested in it, the
  surfaces the fixtures use. The contrast of
  the link text, the external icon and the focus outline on any other surface
  the application puts behind a link is the application's.
- The claims cover the link's own rules, on its examples. Whether link text
  makes sense out of context, and whether the hidden label is in the page's
  language, are not checked.

<!-- /package -->

<!-- package: react -->

- Whether the link leaves the site, and so whether to set `destination="external"`.
- Link text that makes sense out of context, and unique text or a hidden suffix
  when several links on a page would otherwise share a name.
- A real `href` on every link; use a button for an action.
- `rel="noreferrer"` on external links, and `target="_blank"` only where it is
  needed.
- A translated hidden label on pages that are not in English, since the
  stylesheet's labels are English.

<!-- /package -->
