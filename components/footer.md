---
name: Footer
slug: footer
kind: static
summary: The footer at the end of every page, with a return-to-top link, primary links, and the logo, social links and contact details of the organization.
styles-class: pathable-footer
variants:
  - axis: size
    default: default
    values:
      - value: default
        description: A row of primary links and a full secondary section
        styles: none
        react:
          prop: size
          value: default
      - value: slim
        description: Few links, with the contact details beside them
        styles: pathable-footer--slim
        react:
          prop: size
          value: slim
      - value: big
        description: Many links in headed groups, with a sign-up form beside them
        styles: pathable-footer--big
        react:
          prop: size
          value: big
react:
  export: Footer
  props:
    - name: navLabel
      description: 'The name of the footer''s `<nav>`, such as "Footer navigation". Required.'
    - name: logo
      description: 'The logo as `{ src, alt, name }`. Required. `alt` may be an empty string when `name` says the same.'
    - name: links
      description: 'The primary links, each `{ href, label }`. Required for `default` and `slim`; `big` refuses it.'
    - name: groups
      description: "The headed groups of links of the big footer, each `{ heading, headingId?, links }`. Required for `big`; the other sizes refuse it. Each group's list is named by its heading; `headingId` overrides the generated heading ID and is used as given."
    - name: signUp
      description: 'The sign-up area of the big footer as `{ heading, form }`, where `form` is a `Form` the application composes. Required for `big`; the other sizes refuse it.'
    - name: socialLinks
      description: 'The social links, each `{ href, label, icon }`, where `icon` is the sprite symbol name and `label` names the icon. Left out or empty, there is no row. The `slim` size refuses it.'
    - name: contactHeading
      description: 'The heading above the contact details. The `slim` size refuses it.'
    - name: contactLinks
      description: 'The contact links, each `{ href, label }`, in an `<address>`. Left out or empty, there is no `<address>`.'
    - name: returnToTopHref
      description: 'The target of the return-to-top link. Default `#`.'
    - name: text
      description: 'Optional override of the English text: `returnToTop`.'
    - name: sprite
      description: "The URL the social icons' sprite is served from. Default `/assets/img/sprite.svg`. The `slim` size refuses it."
    - name: ref
      description: 'A ref to the footer element.'
accessibility:
  regions:
    - id: social-linkedin-icon
      fixture: default
      selector: '.pathable-footer__social-links > :nth-child(1) .pathable-social-link__icon'
    - id: social-facebook-icon
      fixture: default
      selector: '.pathable-footer__social-links > :nth-child(2) .pathable-social-link__icon'
    - id: social-youtube-icon
      fixture: default
      selector: '.pathable-footer__social-links > :nth-child(3) .pathable-social-link__icon'
    - id: social-instagram-icon
      fixture: default
      selector: '.pathable-footer__social-links > :nth-child(4) .pathable-social-link__icon'
    - id: social-rss-icon
      fixture: default
      selector: '.pathable-footer__social-links > :nth-child(5) .pathable-social-link__icon'
    - id: big-social-linkedin-icon
      fixture: big
      selector: '.pathable-footer__social-links > :nth-child(1) .pathable-social-link__icon'
  families:
    text-contrast:
      cases: [big, default, slim]
    non-text-contrast:
      cases: [big, default, slim]
      regions:
        [
          social-linkedin-icon,
          social-facebook-icon,
          social-youtube-icon,
          social-instagram-icon,
          social-rss-icon,
          big-social-linkedin-icon,
        ]
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [big, default, slim]
    keyboard:
      cases: [big, default, slim]
    name-role-state:
      cases: [big, default, slim]
    target-size:
      cases: [big, default, slim]
    reflow:
      cases: [big, default, slim]
    text-resize:
      cases: [big, default, slim]
    text-spacing:
      cases: [big, default, slim]
    forced-colours:
      cases: [big, default, slim]
      regions:
        [
          social-linkedin-icon,
          social-facebook-icon,
          social-youtube-icon,
          social-instagram-icon,
          social-rss-icon,
          big-social-linkedin-icon,
        ]
    reduced-motion:
      cases: [big, default, slim]
guarantees:
  - id: text
    claim: The footer text is set in Nunito at the theme's body size.
  - id: return-to-top
    claim: The return-to-top link sits in its own row with 20 px of padding above and below, in the theme link colour.
  - id: primary-section
    claim: The primary section has the theme's lightest grey background, and its links are bold PathAble Blue text.
  - id: secondary-section
    claim: The secondary section has 20 px of padding above and below and a light grey background with PathAble Blue text and links.
  - id: social-links
    claim: Each social link is a square the size of a touch target, with 4 px of padding, a translucent dark background that turns white while hovered, and an icon that fills the link.
  - id: slim
    claim: The slim footer shows the primary links in one row beside the contact details, and its logo is at most 48 px wide.
  - id: big
    claim: The big footer shows its primary links in groups of four columns at desktop width, each with a heading in the heading font and the links of the group always expanded, and has a sign-up form beside them.
  - id: layout
    claim: At the mobile-lg width and above the secondary section places the logo on the left and the social links and contact details aligned to the right.
---

# Footer

The footer at the end of every page, with a return-to-top link, primary links,
and the logo, social links and contact details of the organization. Put
`pathable-footer` on a `<footer>` element. At the top level of a page, the
element is the page's `contentinfo` landmark.

## When to use

- The closing area of every page of an application, so a person can always
  find the main sections, support and contact details.

Use something else when:

- the links are the main navigation for the page's content: use the header;
- the links are specific to a section: use `pathable-sidenav`.

The big footer's link groups collapse into an accordion on narrow screens,
which needs JavaScript. This component shows the groups expanded and does not
include that behaviour.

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

Each state is complete markup for one presentation of the footer. Copy the
one closest to what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class to `pathable-footer`.

<!-- /package -->

<!-- package: react -->

Set `size` to `default`, `slim` or `big`; the props are a union on it. Only
`big` takes `groups` and `signUp`, and `slim` takes no `socialLinks`,
`contactHeading` or `sprite`.

<!-- /package -->

<!-- variants -->

## Composition

<!-- package: styles -->

- `pathable-footer__return-to-top`: a row holding a link to the top of the
  page, on a `grid-container`.
- `pathable-footer__primary-section`: the lightest grey area with the primary
  links.
- `pathable-footer__nav`: a `<nav>` inside the primary section. Give it an
  `aria-label` such as `Footer navigation`.
- `pathable-footer__primary-content` and `pathable-footer__primary-link`: one
  primary link in the default and slim footer, and one group heading in the big
  footer.
- `pathable-footer__primary-content--collapsible`: marks a big footer group.
  The group shows its links expanded.
- `pathable-footer__secondary-link`: a link in a big footer group, inside a
  `pathable-list pathable-list--unstyled` list. The list carries `role="list"`
  and is named by the group heading through `aria-labelledby`.
- `pathable-footer__primary-container`: the row of the slim footer's primary
  section.
- `pathable-footer__secondary-section`: the area with the logo, social links
  and contact details.
- `pathable-footer__logo`, `pathable-footer__logo-img` and
  `pathable-footer__logo-heading`: the logo and the organization name.
- `pathable-footer__contact-links`, `pathable-footer__contact-heading`,
  `pathable-footer__address` and `pathable-footer__contact-info`: the contact
  details, in an `<address>`.
- `pathable-footer__social-links`, `pathable-social-link` and
  `pathable-social-link__icon`: the social links. The icon is an `<svg>` that
  references the icon sprite with `<use>` and is named by a `<title>`.
- `pathable-sign-up` and `pathable-sign-up__heading`: the sign-up form of the
  big footer.
- The layout classes `grid-container`, `grid-row`, `grid-gap` and `grid-col-*`
  place the sections as the examples show.

<!-- /package -->

<!-- package: react -->

- `pathable-footer__return-to-top`: a row holding a link to the top of the
  page, on a `grid-container`.
- `pathable-footer__primary-section`: the lightest grey area with the primary
  links.
- `pathable-footer__nav`: a `<nav>` inside the primary section. Footer sets
  its `aria-label` from `navLabel`.
- `pathable-footer__primary-content` and `pathable-footer__primary-link`: one
  primary link in the default and slim footer, and one group heading in the big
  footer.
- `pathable-footer__primary-content--collapsible`: marks a big footer group.
  The group shows its links expanded.
- `pathable-footer__secondary-link`: a link in a big footer group, inside a
  `pathable-list pathable-list--unstyled` list. Footer renders the list
  through `List`, which carries `role="list"`, and names it by the group
  heading through `aria-labelledby`.
- `pathable-footer__primary-container`: the row of the slim footer's primary
  section.
- `pathable-footer__secondary-section`: the area with the logo, social links
  and contact details.
- `pathable-footer__logo`, `pathable-footer__logo-img` and
  `pathable-footer__logo-heading`: the logo and the organization name.
- `pathable-footer__contact-links`, `pathable-footer__contact-heading`,
  `pathable-footer__address` and `pathable-footer__contact-info`: the contact
  details, in an `<address>`.
- `pathable-footer__social-links`, `pathable-social-link` and
  `pathable-social-link__icon`: the social links. The icon is an `<svg>` that
  references the icon sprite with `<use>` and is named by a `<title>` that
  Footer renders from the link's `label`.
- `pathable-sign-up` and `pathable-sign-up__heading`: the sign-up form of the
  big footer.
- The layout classes `grid-container`, `grid-row`, `grid-gap` and `grid-col-*`
  place the sections as the examples show.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The colours are fixed when the package is built. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The links, their targets and their text, and the organization's name, logo
  and contact details.
- The `aria-label` of the `<nav>`, and the accessible name of each social
  link icon.
- The `role="list"` of each big footer group's list, and its name through
  `aria-labelledby` pointing at the group heading.
- The `alt` text of the logo: empty when the name beside it already says the
  same.
- The return-to-top target and the sign-up form's handling of submission.
- Collapsing the big footer's link groups on narrow screens, if the
  application wants it.
- On another surface behind the footer, or on recoloured sections, checking the
  contrast of text, links, icons and focus rings: the claims hold on the white
  page surface the fixtures use and on the grey footer sections as the package
  draws them.
- Meaningful link text and social icon names.
- The logo image's own contrast.
- The sign-up form's validation and error messages.
- The keyboard reach of any narrow-screen collapsing of big footer groups it
  adds.

<!-- /package -->

<!-- package: react -->

- The links, their targets and their text, and the organization's name, logo
  and contact details.
- The `navLabel`, and the `label` that names each social link icon.
- The `alt` text of the logo: empty when the name beside it already says the
  same.
- The return-to-top target and the sign-up form's handling of submission.
- Collapsing the big footer's link groups on narrow screens, if the
  application wants it.
- Footer renders the `role="list"` of each big footer group's list and names
  it by the group heading, with a generated heading ID that `headingId`
  overrides.
- On another surface behind the footer, or on recoloured sections, checking the
  contrast of text, links, icons and focus rings: the claims hold on the white
  page surface the fixtures use and on the grey footer sections as the package
  draws them.
- Meaningful link text and social icon names.
- The logo image's own contrast.
- The sign-up form's validation and error messages.
- The keyboard reach of any narrow-screen collapsing of big footer groups it
  adds.

<!-- /package -->
