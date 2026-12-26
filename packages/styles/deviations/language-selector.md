# USWDS deviations: language selector

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-language-selector-1: Language selector list placed by the selector

- **Component:** language selector
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/language-selector/_wrapper.scss
- **USWDS does:** Places the list through `usa-language__primary` and its last `usa-language__primary-item`, a one-item list around the button, and gives the list a fixed width.
- **PathAble changes:** There is no outer list. The selector is the positioned box, the list hangs below it at its end, is no wider than it and breaks long words, and takes the PathAble body font.
- **Reason:** A list of one item is not a list, and without the item the list is not placed below the button. The fixed width would overflow a narrow container, and the global body font is not shipped.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-language-selector/src/styles/_usa-language-selector.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-language-selector-2: Language selector closed list hidden by hidden

- **Component:** language selector
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/language-selector/_wrapper.scss
- **USWDS does:** Hides the closed list with `aria-hidden="true"`, which its script sets.
- **PathAble changes:** The closed list has `hidden`, and the stylesheet keeps it hidden.
- **Reason:** `aria-hidden` on a list that is not displayed repeats what the display says, and `hidden` is the state the behaviour specification and the server markup hold.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-language-selector/src/styles/_usa-language-selector.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-language-selector-3: Language selector box sizing and pointer

- **Component:** language selector
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/language-selector/_wrapper.scss
- **USWDS does:** Relies on its global border-box sizing and its normalize.
- **PathAble changes:** The button and the two-language link are sized as border boxes and take the pointer cursor.
- **Reason:** The global styles are not shipped, so below the mobile-lg width the full-width link would overflow its container.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-language-selector/src/styles/_usa-language-selector.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-language-selector-4: Language selector chevron on the button

- **Component:** language selector
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/language-selector/_wrapper.scss
- **USWDS does:** Draws no mark on the button; only the list shows that it is open.
- **PathAble changes:** The button carries the USWDS `expand_more` icon while the list is closed and `expand_less` while it is open, drawn `ButtonText` in forced colours, and in forced colours the open list has a border.
- **Reason:** The open and closed button must differ by more than colour, and the list's edge disappears in forced colours.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-language-selector/src/styles/_usa-language-selector.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-language-selector-5: Language selector focus rings

- **Component:** language selector
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/language-selector/_wrapper.scss
- **USWDS does:** Relies on its global focus outline, in the theme focus colour.
- **PathAble changes:** The button and the two-language link take the shared PathAble focus ring, the open list starts 8px below the selector so it does not cover the button's ring, and a link in the list draws a 2px Bright Blue Brooks ring (`Highlight` in forced colours) inside itself.
- **Reason:** The global styles are not shipped, and a ring drawn inside the link is judged against the list's dark background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-language-selector/src/styles/_usa-language-selector.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
