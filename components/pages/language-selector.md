---
name: Language selector
slug: language-selector
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: Links to the site in other languages, behind a Languages button when there are two or more of them.
react:
  export: LanguageSelector
  props:
    - name: languages
      description: The other languages the site is in, each with `href`, `lang`, `name` and an optional `translatedName`. One entry renders a single link; two or more render a button and a list. Required.
    - name: label
      description: The button's text. The default is `Languages`.
    - name: listId
      description: The `id` of the list, unique on the page and used as given. Missing or empty, the selector generates one.
    - name: defaultExpanded
      description: Whether the list is shown at first, when the selector holds its own state. Not with `expanded`.
    - name: expanded
      description: Whether the list is shown now, when your application holds the state. Not with `defaultExpanded`.
    - name: onExpandedChange
      description: Called with the new value each time the list is shown or hidden, in both modes.
    - name: className
      description: Utility classes added after the component classes on the root `<div>`.
    - name: ref
      description: A ref to the root `<div>` element.
accessibility:
  regions:
    - id: collapsed-chevron
      fixture: default
      selector: '.pathable-language-selector__button'
      pseudo: after
    - id: expanded-chevron
      fixture: open
      selector: '.pathable-language-selector__button'
      pseudo: after
  families:
    name-role-state:
      cases: [default, open, two-languages]
    keyboard:
      cases: [default, open, two-languages]
    target-size:
      cases: [default, open, two-languages]
    reflow:
      cases: [default, open, two-languages]
    text-resize:
      cases: [default, open, two-languages]
    text-spacing:
      cases: [default, open, two-languages]
    text-contrast:
      cases: [default, open, two-languages]
    focus-visible:
      cases: [default, open, two-languages]
    forced-colours:
      cases: [default, open, two-languages]
      regions: [collapsed-chevron, expanded-chevron]
      distinct:
        - [collapsed-chevron, expanded-chevron]
    non-text-contrast:
      cases: [default, open]
      regions: [collapsed-chevron, expanded-chevron]
    colour-alone:
      cases: [default, open]
      cues:
        default: A chevron pointing down after the button text.
        open: A chevron pointing up after the button text, above the list of languages.
      distinct:
        - [collapsed-chevron, expanded-chevron]
    reduced-motion:
      cases: [default, open, two-languages]
---

# Language selector

Links to the site in other languages, behind a Languages button when there are
two or more of them. Use it through the `@pathableai/react` `LanguageSelector`:
the package ships the styles with the component, so no consumer applies its
classes. The selector owns whether the list is shown and the attributes that say
so, and the behaviour specification `language-selector.feature` states how it is
shown and hidden.

## When to use

- A site that is published in more than one language, near the top of each
  page.

## States

<!-- examples -->

## Guarantees

With two or more entries in `languages`, a button controls the list of links and
its `aria-expanded` value says whether the list is shown. With one entry there
is no button: the selector is a single link to that language.

The selector also keeps the following, beside the specified behaviour:

- Each link carries `hreflang`. The language's own name carries its `lang`; the
  name in the page's language does not.
- It owns whether the list is shown, from `defaultExpanded` when uncontrolled,
  or reports each change through `onExpandedChange` and shows `expanded` when
  controlled.
- It generates `aria-expanded`, `aria-controls`, `hidden` and the list's `id`
  when you give none, and drops `aria-expanded`, `aria-controls`, `hidden` and
  children passed to it.
- Enter and Space activate the native button, which keeps focus. Focus is not
  trapped in the list, and no arrow key moves it.
- Client code is only in the internal part that holds the button and the list's
  visibility. The links render on the server.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The languages: each URL, language tag, name in its own language and name in
  the page's language.
- Where the selector sits, and the room below it that the open list covers.
- A button text in the page's language, passed as `label`.
- A `listId` unique on the page, when you pass one.
- Remembering the reader's choice, and any analytics.
