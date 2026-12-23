# {{title}}

<!-- package: styles -->

`@pathableai/styles` is compiled CSS: PathAble-branded component classes
(`pathable-*`) and the USWDS design tokens and utility classes under their
USWDS names. It ships no JavaScript. This file is the starting point for an
agent that builds HTML with this installed version; the pages it links to
describe exactly this version.

<!-- /package -->

<!-- package: react -->

`@pathableai/react` is React components that render the `pathable-*` classes
of `@pathableai/styles`. This file is the starting point for an agent that
builds a server-rendered React application with this installed version; the
pages it links to describe exactly this version.

## Supported React versions

This version supports the React versions in its peer dependency ranges:
{{react-versions}}.

## Import the root stylesheet

Import the root stylesheet once, in the application root:

```tsx
import '@pathableai/react/styles.css'
```

It loads the base CSS (tokens and font faces), every component's CSS in the
order of the styles CSS manifest, and the utility CSS. No component imports
styles component CSS; the one exception is a component with an internal styles
implementation, which imports its own internal stylesheet. Import no component
stylesheet yourself; leaving out the root import is an error.

Do not add `@pathableai/styles` to the application's dependencies or import
its stylesheets. `@pathableai/react` depends on the styles version its
components match, and the root stylesheet loads that copy.

## Choose a component

1. Pick a component from the list below. Each links to its page, which says
   when to use it and when to use something else, gives a React example for
   each state, and lists its props, variants, composition, guarantees and what you own.
2. Read the page before you write JSX.
3. Start from the page's example and change only the content and the
   documented props.

{{react-component-pages}}

Stay inside what the pages document:

- Import components only from `@pathableai/react`, never from a `dist` or
  `src` path.
- Choose a variant through the props in the page's Variants table. Do not add
  the `pathable-*` classes a component renders yourself, and do not invent
  modifiers.
- For a part that no component renders, and for utility classes, read
  [the className page](references/class-name.md). It indexes every
  `pathable-*` class, says which component renders it or that you apply it
  through `className`, and names the styles page that documents it.
- Do not use CSS custom properties from the package. They are internal and
  can change in any release.

## Server Components

Every component renders as a React Server Component, and none needs
design-system JavaScript. A static component needs no client boundary. An
interactive component, such as `Accordion`, has client code in the parts its
page names; you still import it from a Server Component, and the content you
pass to it renders on the server. Either way, do not add `'use client'` because a
module imports from `@pathableai/react`. Add a client boundary only where your
own code needs state, effects or event handlers, put that code and the
components it controls in the same client module, and pass no function from a
Server Component to a Client Component.

## Read the styles guidance

What a `pathable-*` class means, and the design tokens and utility classes,
are documented once, in the guidance of `@pathableai/styles`. Read the copy
that `@pathableai/react` resolves, not one the application may also have
installed. Its entry point is `components/SKILL.md` inside that package. Run
this from the application directory to print its path:

```sh
node -p "require.resolve('@pathableai/styles/components/SKILL.md', { paths: [require.resolve('@pathableai/react/package.json')] })"
```

Its component, token and utility pages sit beside it in `components/`, and the
brand rules in `BRAND_RULES.md` at the package root. Follow the brand rules
whenever you choose colours, type or layout. Skip its instructions for loading
the CSS: the root stylesheet loads it.

<!-- /package -->

<!-- package: styles -->

## Choose a component, token or utility

1. Open [index.md](index.md). It lists every page in the package, grouped as
   design tokens, utilities and components, with a one-line summary each.
2. Read the page before you write markup. A page says when to use the part and
   when to use something else, gives an example, and lists its variants, how
   to compose it, what it guarantees and what you own.
3. Start from the page's example markup and change only the content and the
   documented variant classes.

Stay inside what the pages document:

- Use only the classes, elements, modifiers, utility classes, breakpoint
  prefixes and state prefixes that a page documents. A class that is not on a
  page is not part of the contract, even if the CSS happens to contain it.
- Use `pathable-*` component classes, never `usa-*` classes. The CSS has no
  `usa-*` selector, so markup that uses a `usa-*` class gets no styles.
- Use the token and utility classes, such as `bg-primary` or `text-ink`,
  instead of hard-coded colours, font names or sizes.
- Do not use CSS custom properties from the package. They are internal and
  can change in any release.
- Do not write your own CSS for something a component or utility class
  already does.

## Load the CSS

Load the whole bundle once in the application:

```css
@import '@pathableai/styles';
```

The bundle is the theme, the components and the utilities together. The
package also exports each part on its own:

| Import                          | Contains                                    |
| ------------------------------- | ------------------------------------------- |
| `@pathableai/styles`            | Everything: theme, components and utilities |
| `@pathableai/styles/theme`      | Tokens and font faces                       |
| `@pathableai/styles/components` | The `pathable-*` component classes          |
| `@pathableai/styles/utilities`  | The utility classes and the layout grid     |

The components and utilities read their colours, fonts and other values from
the theme, so import `@pathableai/styles/theme` whenever you import either of
them without the bundle.

To load only what some components need, import single files from
`@pathableai/styles/css/<file>` instead:

- Each component page lists, under **Example**, the files that component
  needs, in order. For example, a button needs:

  ```css
  @import '@pathableai/styles/css/base.css';
  @import '@pathableai/styles/css/button.css';
  @import '@pathableai/styles/css/icon.css';
  @import '@pathableai/styles/css/utilities.css';
  ```

- `base.css` holds the tokens and font faces; every component needs it.
  `utilities.css` holds the utility classes; you need it for any utility
  class.
- For several components, import the union of their lists, each file once,
  in the order of [`dist/css/manifest.json`](../dist/css/manifest.json),
  which is the order of the bundle. Rules in the same cascade layer win by
  source order, so a different order can change how components look.

Every rule sits in one of three cascade layers, lowest priority first:
`pathable.base`, `pathable.components` and `pathable.utilities`. A utility
class therefore beats a component class whatever order the files load in,
and CSS of your own that is in no layer beats every package rule. The fonts
and images the CSS needs ship in the package and load without any setup.

<!-- /package -->

## What the package owns and what you own

<!-- package: styles -->

The package owns what each page lists under **Guarantees**: the look of the
classes, such as their colours, spacing, focus indicator, touch target size
and how they respond to the viewport width. It owns nothing else.

You own:

- the HTML: the right element for the job, such as a `<button>` for an action
  and an `<a>` for navigation, labels and accessible names, heading order and
  landmarks;
- every ARIA attribute and its state, and every behaviour. The package ships
  no JavaScript, so anything that opens, closes, moves focus or responds to
  the keyboard beyond what the browser does for the element is yours to build;
- the content, and the contrast of any colour combination that no page
  documents;
- everything a page lists under **The consumer owns**.

<!-- /package -->

<!-- package: react -->

The package owns what each component page lists under **Guarantees**,
including its **React guarantees**: the markup each component renders, the
classes on it, the IDs it generates and the label and ARIA references between
them, and the look those classes give. For an interactive component, such as
`Accordion`, it also owns the state and attributes its page lists under
**Guarantees**, which is client code only in the parts the page names. It owns
nothing else.

You own:

- what you pass in props: labels and accessible names, hint and error text,
  and the content;
- the page around the components: the right element for anything you build
  yourself, heading order and landmarks;
- validation: when a control is invalid, what its message says and when the
  message is announced;
- every behaviour your own code adds, such as state, event handlers and
  moving focus;
- the contrast of any colour combination that no page documents;
- everything a page lists under **The consumer owns**.

<!-- /package -->

<!-- package: styles -->

## The dark background

Put content on the dark blue surface inside an element with
`pathable-dark-background`. It sets white text, and plain text inside it
inherits white. Each component page states in one sentence how it behaves here; this section is the full reference.

- A `pathable-link`, and a bare `<a>`, directly on the dark surface is #eef0f4
  at rest and visited, and #f6f8f9 hovered and pressed. All four are at least
  4.5:1 on the background.
- A light surface nested in it keeps the text and link colours it has outside
  the container. The light surfaces are every background utility that gives
  the brand text colour at least 4.5:1 (`bg-white`, `bg-base-lightest`,
  `bg-base-lighter` and the other light `bg-*` utilities, and their `hover:`
  variants while hovered), the card container, the summary box, the label of a
  white checkbox or radio tile (neither checked nor indeterminate, or disabled
  or `aria-disabled`; a checked or indeterminate tile is tinted), the table,
  the breadcrumb, the pagination, the alert and the footer sections. Text
  there is the brand text colour, and a `pathable-link` is Tech Teal, #015a76,
  visited or not.
- The nearest container decides, so a `pathable-dark-background` nested in a
  light surface nested in a `pathable-dark-background` shows white text and
  pale links again.
- Hints, error messages, checkbox and radio descriptions, calendar days,
  process list headings and links in a form are white or pale on the dark
  surface, and take their own colours on a light surface nested in it.
- Components and utilities with their own dark text colour and no surface of
  their own keep it, so they are dark on dark if you put them straight on the
  dark surface: checkbox and radio labels, outline and unstyled buttons (use
  `pathable-button--inverse` on the dark surface), side navigation, table
  captions and the cells of a stacked table on a narrow screen, the footer's
  return-to-top link and colour utilities such as `text-ink`. Put these on a
  light surface, such as a `bg-white` block or a card.

<!-- /package -->

<!-- package: styles -->

## Accessibility evidence

Each release runs the accessibility claims check on the commit it publishes
and attaches the check's report to its GitHub release. The report for this
version is {{accessibility-report}}. It names the claims (families and
checkers), fixtures, conditions, tool versions and each result. Every static
component declares claims and is checked: a release whose report leaves one
out, or lists one as not enrolled, is not published. The checks run in Chromium only and claim
nothing about Firefox, Safari or any other browser engine; the report states
this in its `scope` entry.

## Follow the brand rules

[BRAND_RULES.md](../BRAND_RULES.md) gives the PathAble colour and typography
rules: which colours lead and which support, the colour pairings that are
readable, the type roles and how headings, subheadings and body text relate.
Follow them whenever you choose colours, type or layout. Do not introduce
colours or typefaces outside them, and put accessibility before brand
expression when the two conflict.

<!-- /package -->

## Report a bug

When the CSS does not do what a page says, or a page or example is wrong,
report it at
<https://github.com/PathableAI-org/styles/issues/new?template=bug.md>. Search
the existing issues first. Give:

<!-- package: styles -->

- the package, `@pathableai/styles`, and the installed version from its
  `package.json`;

<!-- /package -->

<!-- package: react -->

- the package, `@pathableai/react`, and the installed version from its
  `package.json`, with the version of the `@pathableai/styles` copy it
  resolves;

<!-- /package -->

- the page slug, such as `button`, or `tokens`, `utilities`, `packaging` or
  `documentation` for something that is not one component;
- what you observed and what you expected, with the browser and viewport
  width;
- the guarantee it breaks, as `<page>/<guarantee-id>` (for example
  `button/focus-ring`), when the page states one;
- the smallest markup that shows it, starting from the page's example.

Include no credentials, private data or sensitive content. Do not work around
a defect with package custom properties; they are not part of the contract,
and `usa-*` classes are not styled at all.
