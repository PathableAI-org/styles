# PathAble Styles

<!-- package: styles -->

`@pathableai/styles` is compiled CSS: PathAble-branded component classes
(`pathable-*`) and the USWDS design tokens and utility classes under their
USWDS names. It ships no JavaScript. This file is the starting point for an
agent that builds HTML with this installed version; the pages it links to
describe exactly this version.

<!-- /package -->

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

<!-- package: styles -->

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

A guarantee marked `status: unmet` is expected behaviour that the package does
not have yet: do not rely on it, and work around it in your own code if you
need it. A guarantee marked `status: unverified` was read from the package
source and is believed true, but no test checks it yet: rely on it, and
check it in your own product if it matters. A guarantee with no `status` is
met and tested.

<!-- package: styles -->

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
