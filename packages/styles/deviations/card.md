# USWDS deviations: card

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-053: Card group side margins

- **Component:** card
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Pulls the card group out by half the card gap, a 0.5rem negative margin on the left and right, and gives each container the same margin back.
- **PathAble changes:** The group has no side margin, so it sits on its parent's edges. Each container keeps its own 0.5rem side margins.
- **Reason:** A group placed at the edge of the page reached 0.5rem past it on each side, which can scroll a narrow page sideways. The component page promises a group with no margin.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-054: Card fills its group and may shrink

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** From the flag breakpoint lays the card group out as a flex row, where a card with no width or column class is sized by its content and cannot shrink below its longest word.
- **PathAble changes:** A card in a card group has `width: 100%` and `min-width: 0`, at zero specificity, so it fills the group and a width or column utility on it still wins.
- **Reason:** With `min-width: 0` a long word, enlarged by browser text zoom, wraps inside the card instead of widening it past the group.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-055: Card heading wraps long words

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves the card heading to break text only at spaces.
- **PathAble changes:** The heading takes `overflow-wrap: break-word`, so a word breaks only when it does not fit its line.
- **Reason:** A long single word in the heading, enlarged by browser text zoom on a narrow screen, ran past the card.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-056: Card heading weight

- **Component:** card
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves the card heading at the browser's default heading weight, bold.
- **PathAble changes:** The heading has weight 400.
- **Reason:** The approved brand typeface, Fredoka, ships only Regular, so bold is synthesised, and USWDS settings cannot set the card heading weight. The weight decides what text-contrast measures: at 1.5rem (24px) the heading is large text at either weight and needs 3:1, but a heading made smaller than 24px at weight 400 is normal text and needs 4.5:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-057: Flag card layout needs a wide card

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** From the flag breakpoint, gives every flag card a 15rem media column beside the text, however narrow the card is.
- **PathAble changes:** The column layout applies from the flag breakpoint only when the card is at least 30rem wide, checked with a container query; otherwise a flag card stacks like a card with media. From the breakpoint a flag card is an inline-size query container with an intrinsic width of 30rem, or the viewport width if that is less, `min-width: 0` and `max-width: 100%`.
- **Reason:** In a narrow card, or with browser text zoom, the 15rem column left the text a column too narrow to read, and long words ran out of it. The threshold is in rem, so it grows with the root text size.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-058: Card button wraps inside its part

- **Component:** card
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Leaves a button in a card header, body or footer at its own width, with a label that breaks only at spaces.
- **PathAble changes:** A button directly in a card part has `max-width: 100%` and `overflow-wrap: anywhere`, so it is never wider than the part's content box and a word breaks inside only when it alone is wider than the button.
- **Reason:** At 200% text on a 320px screen a long word in the label was wider than the part, and the label ran out of the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-059: Card exdent part button keeps its padding

- **Component:** card
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Gives every direct child of an exdent header, body or footer 2px of side padding, which replaces a button's own side padding there.
- **PathAble changes:** A `pathable-button` directly in an exdent part keeps its own side padding (1.25rem; 1.5rem for `--big`; none for `--unstyled`), and the 2px becomes an inset: a 2px left margin and a max-width 4px less than the part.
- **Reason:** A button in an exdent part looks and sizes as it does everywhere else, with its label clear of its edges. Filed under target-size because the register requires a claim family: the button's padding sets its size as a target. It is not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-060: Card container box sizing

- **Component:** card
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Includes the `border-box-sizing` mixin on `.usa-card__container`, which with the theme's border-box setting also gives every descendant `box-sizing: inherit`.
- **PathAble changes:** The container takes USWDS's other declarations and `box-sizing: border-box` on itself only; the card's own parts get border-box at zero specificity, and content a consumer places in a card keeps its own box sizing.
- **Reason:** Content placed in a card keeps the sizes it has outside one, and the container's height of 100% plus its borders stays inside the card instead of reaching into the margin below it. Filed under reflow because the register requires a claim family: it is a layout choice, not a fix for a measured reflow failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` and `packages/uswds-core/src/styles/mixins/layout/border-box-sizing.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-061: Card lone footer button margin

- **Component:** card
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-card.scss
- **USWDS does:** Removes the right margin of `.usa-card__footer .usa-button:only-of-type`, any button in the footer that is the only one of its element type among its siblings, at any depth.
- **PathAble changes:** Removes the right margin only of a `pathable-button` that is the footer's direct, only child.
- **Reason:** A lone action button ends at the footer's content edge, as in USWDS, without the USWDS selector also reaching every button inside a button group in the footer, whose spacing and segmented joints rely on their own margins. Filed under target-size because the register requires a claim family: the margin spaces the button from other targets. It is not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-card/src/styles/_usa-card.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
