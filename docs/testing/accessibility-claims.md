# Accessibility claims

A component page that is static and public in styles declares the accessibility
claims it makes, and the
claims runner decides each one in a browser. Any other component page may declare
them too, and they are decided on its canonical HTML fixtures the same way. This document owns the list of
claim families, the declaration format, the checks and the commands.
An enrolled page shows its claims, their criteria, its non-colour cues and the
families it does not claim in an Accessibility section, generated from the
declaration by `<!-- accessibility -->`. The section is the same on the
installed page and in Storybook, and the React guidance has none. The raw
declaration is removed from the rendered pages' front matter, so consumers are
not shown how the claims are checked.

## Standing rules

- Every claim is decided by an automated check and traces to a criterion.
- An indeterminate result is never a pass. It fails the run.
- No exception, allowlist or suppression is used to reach a pass.
- Every component page static and public in styles declares its claims. Such a
  page without a declaration is a declaration error, so a new one enrolls when it is
  added. A declaration present on the base branch cannot be removed, and a
  family claimed there cannot be dropped or marked not applicable.
- A failure whose cause is shared CSS gets its own issue, ordered before every
  component it blocks.
- Claims come from one source, the page's declaration, and read the same on
  every surface that shows them.
- Every component page states what the consumer owns, including what the checks
  leave to the application, such as contrast against a surface it supplies.
- Every USWDS deviation a fix makes is recorded in the
  [component's deviation register](../../packages/styles/deviations/README.md) with its reason and
  an upstream reference, and its override cites it.
- Every declared claim passes on every enrolled fixture in every release.
- Each release's evidence names what it covers: the claims, fixtures,
  conditions, tool versions, the browser engine (Chromium only) and results.
  No static component is left out as not enrolled. The checks claim nothing
  about Firefox, Safari or any other browser engine.

## Families

The list is closed. A declaration names every family exactly once, either
claimed or marked not applicable.

| Id                  | Family                           | Criterion                                                                 |
| ------------------- | -------------------------------- | ------------------------------------------------------------------------- |
| `text-contrast`     | Text contrast                    | WCAG 2.2 1.4.3                                                            |
| `non-text-contrast` | Non-text contrast                | WCAG 2.2 1.4.11                                                           |
| `colour-alone`      | State not shown by colour alone  | WCAG 2.2 1.4.1                                                            |
| `focus-visible`     | Focus visible                    | WCAG 2.2 2.4.7, 2.4.11, 1.4.11                                            |
| `keyboard`          | Keyboard reach and focus order   | WCAG 2.2 2.1.1, 2.4.3                                                     |
| `name-role-state`   | Name, role, state, relationships | WCAG 2.2 4.1.2, 1.3.1                                                     |
| `target-size`       | Target size (24 px)              | WCAG 2.2 2.5.8                                                            |
| `reflow`            | Reflow                           | WCAG 2.2 1.4.10                                                           |
| `text-resize`       | Text resize                      | WCAG 2.2 1.4.4 and the PathAble criterion of no sideways scroll at 375 px |
| `text-spacing`      | Text spacing                     | WCAG 2.2 1.4.12                                                           |
| `forced-colours`    | Forced colours                   | PathAble criterion                                                        |
| `reduced-motion`    | Reduced motion                   | PathAble criterion                                                        |

Every family has a checker. A family a component does not need is marked not
applicable with a reason instead.

## Conditions

Each check runs under conditions, and the runner confirms inside the page that
each took effect. A condition that did not take effect makes its results
`indeterminate`, never a pass.

A fixture is checked only once every external sprite its icons draw
(`<use href="/assets/img/sprite.svg#…">`) has loaded. A sprite that fails to
load, or has not loaded after 10 seconds, makes the fixture's results
`indeterminate`, and the detail names the sprite. A sprite file that does not
exist stops the run with an error that names it, and no report is written.

| Condition                                                           | What it sets                                                          | How it is confirmed                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `width-1280`, `width-375`, `width-320`                              | Viewport width, with a height of 800 px                               | `innerWidth` equals the width                                                                                                                                                                                                                                                                                                                    |
| `text-200-width-1280`, `text-200-width-375`                         | Chromium's standard font size doubled to 32 px                        | The root element's computed font size is 32px, and every element in scope whose own text is shown (as [Text resize](#text-resize) sets for `display: contents`) has at least 1.99 times the font size it has at the default 16 px, measured on the same page before the size is doubled; a fixture that pins the root or an element's size fails |
| `text-spacing-width-1280`, `text-spacing-width-375`                 | The WCAG 1.4.12 line, letter, word and paragraph spacing              | Every element in scope whose own text is shown has the computed line height, letter spacing and word spacing, and every rendered `p` in scope a bottom margin of twice its font size, each within 0.5 px                                                                                                                                         |
| `forced-colours-light-width-1280`, `forced-colours-light-width-375` | Forced colours (`forced-colors: active`) with the light colour scheme | `matchMedia('(forced-colors: active)')` matches, and the system colour `Canvas` is lighter than `CanvasText` (relative luminance)                                                                                                                                                                                                                |
| `forced-colours-dark-width-1280`, `forced-colours-dark-width-375`   | Forced colours with the dark colour scheme                            | `forced-colors: active` matches, and `Canvas` is darker than `CanvasText`                                                                                                                                                                                                                                                                        |
| `reduced-motion-width-1280`, `reduced-motion-width-375`             | The reduce motion preference (`prefers-reduced-motion: reduce`)       | `matchMedia('(prefers-reduced-motion: reduce)')` matches                                                                                                                                                                                                                                                                                         |

A selector that matches no element in the rendered fixture also makes its
results indeterminate. "Rest" below means no hover and no focus. Each forced
colours condition names its palette, `light` or `dark`; the report's `palettes`
holds, for each palette used, the system colours read in the page (`Canvas`,
`CanvasText`, `LinkText`, `VisitedText`, `ActiveText`, `ButtonFace`,
`ButtonText`, `ButtonBorder`, `Field`, `FieldText`, `Highlight`,
`HighlightText`, `SelectedItem`, `SelectedItemText`, `Mark`, `MarkText`,
`GrayText`, `AccentColor` and `AccentColorText`) as `rgb()` or `rgba()` text,
and every forced colours result names its palette in its detail.

## Structural families

The scope of a case is the whole fixture, or for a state (see
[Declaration](#declaration)) its element and descendants. An interactive
element is an `a[href]`, `button`, `input` (not hidden), `select`, `textarea`
or `summary`, a `tabindex` other than -1, an editable `contenteditable`, or an
element with a widget role. Disabled, inert and unrendered elements are left
out.

### Name, role, state and relationships

Runs at 1280 px and 375 px, at rest. It passes when both checks pass.

- `name-role-state/axe`: axe-core with the `wcag412` and `wcag131` tags and the
  harness's disabled rules finds no violation. An axe incomplete result is
  indeterminate.
- `name-role-state/references`: every `for`, `aria-labelledby`,
  `aria-describedby`, `aria-controls`, `aria-owns`, `aria-activedescendant`,
  `aria-details`, `aria-errormessage`, `headers` and `list` reference names an
  element in the page.

### Keyboard reach and focus order

Runs at 1280 px and 375 px. The runner presses Tab from the start of the page
and records each element that takes focus inside the fixture, until focus
leaves it or comes back to a recorded element. A scroll container that Chromium
makes a Tab stop counts as a focus stop.

- `keyboard/reach`: every interactive element in scope is a focus stop. A radio
  button counts as reached when any radio of its group (same name and form) is
  a focus stop, as the browser's own arrow key navigation then reaches it.
- `keyboard/order`: the focus stops in scope follow the declared `focus-order`
  (same length, each selector matching the stop at that position), or document
  order when none is declared.
- `keyboard/visible-when-focused`: each focus stop in scope has a box wider and
  taller than 1 px, inside the viewport, and at least one of the box's client
  rectangles (one per line for a wrapped inline link) larger than 1 by 1 px has
  the element or a descendant at that rectangle's centre. For an element that
  has no such box, such as an off-screen native input, one of its labels stands
  in for it, and the label or a descendant of it at the centre also counts. An
  element that takes focus while off the page fails.

### Target size

Runs at 1280 px and 375 px, at rest. Check `target-size/minimum`: each
interactive element in scope has a box of at least 24 by 24 px, or passes the
spacing exception. The box is the element's own, or the largest of its labels'
boxes when larger, so a label can supply the size of an off-screen input. The
spacing exception holds when a 24 px circle on the element's centre meets no
other target and no other undersized target. An inline link inside a sentence
of other text passes. An element whose box lies entirely at a negative page x
or a negative page y, where no scrolling can bring it into view (such as
content moved to `left: -999em` to hide it visually), is off the page: it is
neither checked nor counted as another target.

### Reflow

Runs at 320 px, at rest. Check `reflow/page-scroll`: the page does not scroll
sideways. Content that scrolls inside its own container does not widen the
page, so two-dimensional content passes by scrolling in a container. The
detail names the widest elements outside any container.

### Text resize

Runs at 200% text, at 1280 px and 375 px. Checks:

- `text-resize/page-scroll` (375 px only): the page does not scroll sideways.
- `text-resize/clipped`: no element that hides overflow loses text. Each axis
  is checked on its own: the content is no more than 1 px wider than the box
  when `overflow-x` is `hidden` or `clip`, and no more than 1 px taller when
  `overflow-y` is, so a container that scrolls sideways and hides vertical
  overflow is not clipping. Elements of 1 by 1 px or smaller, such as visually
  hidden text, and elements off the page are skipped.
- `text-resize/overlap`: no text of one element overlaps text of another by
  more than 1 px in both directions, unless one contains the other. Each text
  rectangle is clamped to its line box: when the larger of the element's
  computed line height and its font size is a length smaller than the
  rectangle's height, the rectangle is shrunk by half the difference at top and
  bottom (a `normal` line height leaves it as it is), so a line height pinned
  below the font size still overlaps. Text inside an element of 1 by 1 px or smaller, or inside an element off
  the page, is skipped.

An element is off the page when its box has a size and lies entirely at a
negative page x or a negative page y, where no scrolling can bring it into view.
A box with no size, such as `display: contents`, is never off the page. A
`display: contents` element has no box of its own, so it neither hides the
text inside it from the overlap checks or from the confirmation that 200% text
and the text spacing overrides took effect, nor puts it off the page. Those
checks treat text as shown when the nearest element around it that has a box
is rendered and the element that holds the text has `visibility: visible`, so
visible text inside a `visibility: hidden` box is still checked.

### Text spacing

Runs under the text spacing condition, at 1280 px and 375 px. Checks
`text-spacing/clipped` and `text-spacing/overlap` apply the two text rules
above, with the same axis-specific clipping, line-box clamping and skipping of
off-page elements. The condition counts as taken effect only when the paragraph
spacing did too.

## Visual families

The six visual families run in Chromium at a device scale factor of 1. Computed
style is used wherever it gives the answer. Where it cannot (a mark drawn by an
SVG image, a ring that may be clipped), rendered pixels are measured in a
region the component page declares. No colour is taken on the page's word, and
a colour or region the check cannot resolve is `indeterminate`, with no
exception or allowlist.

### Colour maths

Contrast is the WCAG 2.x ratio: relative luminance from sRGB channels divided
by 255 (`c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4`, weighted
0.2126, 0.7152 and 0.0722), then `(L1 + 0.05) / (L2 + 0.05)` with the lighter
colour first. A ratio is never rounded up: 4.49 fails 4.5. Computed colours are
normalised in the page through a 2D canvas, so any CSS colour syntax works; a
colour the canvas rejects is indeterminate. Pixels come from a full-page
screenshot decoded with `node:zlib` (no added dependency). Two pixels "differ"
when their contrast ratio is at least 3:1. An "enough" count is at least 4
pixels and at least 1% of the area measured.

### Interactions

Each result row covers one case, condition and checker and aggregates every
measurement of it: `violation` when any measurement found a fault, else
`indeterminate` when any could not decide, else `pass`. The detail says how
many measurements ran (rest, N hovered, M focused) and names each fault with
its interaction, such as "while hovering `#fixture > a.x`" or "while
`#fixture > button` focused".

- Rest: nothing inside `#fixture` matches `:hover` and nothing in it has focus;
  otherwise the rest measurement is indeterminate.
- Hovered: each interactive element in scope, with the pointer at the centre of
  the first rendered fragment of its box (the first client rect with a width and
  height above 0, so an inline link that wraps onto two lines is hovered on its
  first line; the bounding box centre when there is none), or of its largest
  on-page label's when its own box is off the
  page or 1 px or smaller (such as an off-screen native checkbox). An element
  with neither an on-page box nor an on-page label is not a hover target. The element or that label must match `:hover`, else that
  measurement is indeterminate. Running transitions are awaited, up to 3 s, before the page is
  measured, except under reduced motion, which reads them as they start.
- Focused: each Tab stop in scope, reached by pressing Tab as the keyboard
  family does, starting with nothing hovered. It must be `document.activeElement`
  and match `:focus-visible`, else that measurement is indeterminate.

Hiding a graphic to measure it removes focus and hover from an element; the
runner puts both back before the next measurement.

Chromium can shrink the viewport to 1 by 1 px for a frame while it captures a
page taller than the viewport, which takes focus from an element that is not
rendered that narrow. A capture during which the viewport resized or a rendered
element lost focus is taken again with focus and pointer put back; after eight
such captures in a row the measurement is indeterminate.

| Family              | Criterion                      | Conditions                         | Interactions                                                              | Checkers                                                                                                  |
| ------------------- | ------------------------------ | ---------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `text-contrast`     | WCAG 2.2 1.4.3                 | `width-1280`, `width-375`          | rest, hovered, focused                                                    | `text-contrast/text`                                                                                      |
| `non-text-contrast` | WCAG 2.2 1.4.11                | `width-1280`, `width-375`          | rest, hovered, focused                                                    | `non-text-contrast/fields`, `non-text-contrast/regions`                                                   |
| `colour-alone`      | WCAG 2.2 1.4.1                 | `width-1280`, `width-375`          | rest                                                                      | `colour-alone/distinct`                                                                                   |
| `focus-visible`     | WCAG 2.2 2.4.7, 2.4.11, 1.4.11 | `width-1280`, `width-375`          | focused                                                                   | `focus-visible/ring`                                                                                      |
| `forced-colours`    | PathAble criterion             | the four forced colours conditions | fields and regions: rest, hovered, focused; ring: focused; distinct: rest | `forced-colours/fields`, `forced-colours/regions`, `forced-colours/focus-ring`, `forced-colours/distinct` |
| `reduced-motion`    | PathAble criterion             | the two reduced motion conditions  | rest, hovered, focused                                                    | `reduced-motion/animations`                                                                               |

### Text contrast

Check `text-contrast/text`. It measures every text node in scope with
non-whitespace text whose element is rendered, larger than 1 by 1 px and on the
page, and the value (when empty, the `::placeholder`) of each text-entry
`input` and `textarea` in scope, the selected option's label of each `select`
(a list box is indeterminate) and the value of each `button`, `submit` and
`reset` input (a `submit` or `reset` input without a `value` attribute shows
the browser's default label), each in the control's own colour on its own
background. A control that displays no text, such as an empty text-entry field
without a placeholder, a `select` with no options or a blank selected option,
a `button` input with no value, or a text-entry field whose value or placeholder
is only whitespace, is skipped; a password field shows a bullet for each
character of its value, spaces included, so it is measured. An option's label
is its `label` attribute when that is not blank, else its text. A failure names
the text that was measured. Text directly in a `display: contents` element is
measured too: it has no box of its own, so it is shown when the nearest element
around it that has a box is rendered and the element that holds the text has
`visibility: visible` (as [Text resize](#text-resize) sets for
`display: contents`), and its size and position are those of that nearest
element with a box. It is skipped when it has no client rectangle (as fallback
content inside a `canvas` or `object`), and when it is laid out but not
painted: in the closed body of a `details` (outside its first `summary`), or
when the nearest element around it that has a box is `content-visibility:
hidden` (as `hidden="until-found"` makes). The overlap checks of
[Text resize](#text-resize) and [Text spacing](#text-spacing) skip such text
by the same rule. A rendered `::before`
or `::after` in scope whose `content` shows text (a string with non-whitespace
characters, a counter or `attr()`; not `none`, `normal`, a blank string or only
an image) is measured too: its computed colour over the background found from
its host element (its own background first), sampled at the centre of its box
from the Chrome DevTools Protocol, large text decided from its own size and
weight; a pseudo-element whose box cannot be read is indeterminate, and one
whose own box is 1 by 1 px or smaller or off the page (such as a visually
hidden screen-reader label at `left: -999em`) is skipped, since it is not
shown. Generated text on a host that is itself `content-visibility: hidden` is skipped, as it is not painted. Generated text on a `display: contents` host is shown when the
nearest element around the host that has a box is rendered and the host has
`visibility: visible`; it is skipped inside `canvas` fallback content, in the
closed body of a `details` or in a `content-visibility: hidden` box, and its own box still decides the size and
off-page tests. Elsewhere, such as fallback content inside a loaded `object`,
its box cannot be read and it is indeterminate. A
`::placeholder` with an `opacity` below 1 is indeterminate. Text inside a disabled control, a
`[aria-disabled="true"]` element or a disabled fieldset, and the label of a
disabled control, is exempt (WCAG exempts inactive components) and counted in
the detail.

- Foreground: the computed `color` (or `-webkit-text-fill-color` when it
  differs from `currentcolor`), composited over the background. A `text-shadow`
  other than `none`, or a non-zero `-webkit-text-stroke-width`, is
  indeterminate.
- Background by computed style: from the text's element up through its
  ancestors, compositing `background-color` layers until one is opaque, else
  over the canvas (white). It is indeterminate when any element on that walk has
  a `background-image` other than `none`. The walk passes over a
  `display: contents` element, which paints no box and so no background.
  Separately, an `opacity` below 1, a
  `filter` or `backdrop-filter` other than `none`, or a `mix-blend-mode` other
  than `normal` on the text's element or any ancestor up to the root makes the
  text indeterminate, even above an opaque background. That holds on a
  `display: contents` element too, though it paints no box (a conservative
  result).
- Pixel cross-check: the page is captured with all text transparent, and any
  text selection transparent too (Chromium selects a text input's value when
  Tab focuses it), and the centre of each client rectangle of the text is
  sampled. Selection colours, the browser's or a stylesheet's `::selection`,
  are therefore not measured. Each sample must match the computed background
  within a ratio of 1.05, else that text is indeterminate ("the rendered
  background differs from computed style"). While an element is focused, a
  rectangle whose sample point lies in that element's outline band (its box
  grown by outline offset plus width, excluding its box grown by the offset) is
  left out; the remaining rectangles decide, and text with none left is not a
  mismatch. An element drawn in more than one box
  (an inline element wrapped onto several lines) has the band of each box, one
  per client rectangle, and a point in any of them is left out. A
  backdrop that computed style does not see, such as a positioned
  pseudo-element, is caught here. A `display: contents` element is never a
  scroll container. Text clipped by an ancestor that scrolls
  (computed `overflow-x` or `overflow-y` of `auto` or `scroll`) is sampled where
  it is painted: the runner scrolls those containers, innermost first, to bring
  the text's centre into their visible box, captures again (one capture serves
  every text that is then visible), samples, and restores the scroll positions.
  Text whose line centres cannot all be brought into view together (they span more than the container's visible box) is indeterminate ("the text cannot be
  scrolled wholly into view of its scroll container"). Generated text (`::before` and
  `::after`) and text clipped by `overflow: hidden` or `clip` are sampled in
  place, so clipped text stays indeterminate.
- Threshold: at least 4.5:1, or 3:1 for large text (computed size of at least
  24 px, or at least 18.66 px with weight of at least 700), at the default text
  size. A violation names the element, the ratio to two decimals, the required
  ratio and both colours.

### Non-text contrast

- `non-text-contrast/fields`: each rendered, on-page `select`, `textarea` and
  `input` of a text-entry type (not hidden, checkbox, radio, range, button,
  submit, reset, image, file or color) in scope. The field's box grown by 3 px
  is captured as rendered and with `visibility: hidden` on the field. On each of
  the four sides, at least 50% of the side's length must have a pixel that
  differs between the two captures within the 6 px band straddling the border
  box edge (3 px outside to 3 px inside). A violation names the field and the
  sides that fail. With the declaration's `field-boundary` key (see
  [Declaration](#declaration)), a field that has an ancestor inside the fixture
  matching the selector and draws no border of its own (on each side the
  computed border width is 0 or the style is `none` or `hidden`) is measured
  differently: the nearest such ancestor's
  border box is the box, and that ancestor, not the field, is hidden for the
  second capture. A violation then ends `(boundary drawn by <path>)`, and an
  indeterminate result names the field the same way. A field with no matching
  ancestor, or that draws a border of its own, is measured as above, without the
  suffix.
- `non-text-contrast/regions`: each region the family lists (see
  [Declaration](#declaration)) that is in a fixture of the case, by the drawn
  rule below. In a state case, a region whose element is not inside the state's
  element is not measured.

**The drawn rule.** A region's box is captured as rendered and with its graphic
hidden by an injected style that is removed afterwards. `hide: element` (the
default) sets `visibility: hidden` on the element, or on its pseudo-element;
`hide: image` sets `background-image: none`, `mask-image: none` and
`-webkit-mask-image: none` on it; `hide: outline` sets `outline-style: none` on
it, so only the pixels the outline draws count, and the text, background and
whatever lies behind the element stay the same in both captures (for a ring
drawn around text). The painted pixels are those whose two
captures differ by 3:1. The region passes when there are enough of them;
otherwise it is a violation: "nothing drawn in region <id> reaches 3:1 against
what is behind it". The region's box is the element's border box, or with
`pseudo` the pseudo-element's border box from the Chrome DevTools Protocol,
shrunk by `inset` px on every side (negative grows it) and rounded outward. It
is indeterminate when the selector matches nothing, the pseudo-element does not
exist, the box has no area or it cannot be brought inside the page.

A region with `widths` is drawn only at those viewport widths: it is measured
only under conditions of those widths, and under one of them a region with no
box is indeterminate as above. A region without `widths` is measured at every
width the family runs at.

### Colour not alone

Check `colour-alone/distinct`, at rest. It runs once per group of `distinct`
(see [Declaration](#declaration)), and its row names the group's fixtures
joined with `+` as the fixture and `-` as the state. The regions of a group
must have the same height within 1 px and the same text (trimmed,
whitespace collapsed, plus the text each form control in the region
displays: a text field's value (a password field's as bullets) or, when empty,
its placeholder, a select's
selected option labels, a button input's value; a checkbox, radio, range,
color, hidden, file or image input adds nothing). For a region declared with `pseudo`, the compared text is the
pseudo-element's own generated text (its string `content`), not its host's
text. If the regions differ in height or text, the check is indeterminate. Each
capture is reduced to ink and paper: paper is its most common colour, ink is
every pixel at least 3:1 from paper, and a pixel under 2:1 from paper is paper;
in between it is ambiguous. A position ambiguous in either region is left out.

The regions are compared under the alignment that makes them most alike: the
narrower region's columns map in order onto the wider one's, dropping the extra
columns, and when the heights differ by 1 px the taller region drops one row,
wherever that makes the two most alike. The compared area is the narrower width
by the smaller height. Ink that only the wider (or taller) region has, in
columns totalling no more than the width difference or in the one dropped row,
such as a narrow bar or icon only the wider region has, may not count. That
errs toward a violation, never a false pass.

Two alignments are judged: the one with the fewest differing pixels (then the
fewest left out), and the one that also weighs left-out pixels (each differing
pixel counting as 100, the inverse of the 1% rule, so a pair passes only when
no alignment would be a violation). The 1% is a share of the compared area
less the left-out pixels and the blank columns. An aligned column pair is blank
when the narrower capture's column and the wider capture's column are each all
paper (every pixel under 2:1 from that capture's paper, over its full height,
including any dropped row, but ignoring that capture's rule rows: rows that are
ink, 2:1 or more from paper, across the capture's full width, such as a 1 px
divider along the region's edge) and the pair has no differing and no left-out
pixel under that alignment. A rule must therefore match in both captures: one
that changes colour (by 3:1 in forced colours) or position, or exists in only
one capture, gives a differing pixel, so its cell is not blank. The exception
is a rule on a row the taller capture drops: that row is never compared, so the
rule is not seen. A blank column holds no difference by definition, so its
pixels leave the area the 1% is taken of, as left-out pixels do, and a small cue
in a wide, mostly paper region can be enough. The alignment's key counts blank
pixels like left-out ones, so each judged alignment is still the most
violation-prone. The floor of 4 differing pixels stays. The cap below is still
measured against the whole compared area, blank columns included. In forced
colours papers that differ by 3:1 or more give differing pixels, so those
columns are not blank. A colour-only pair still has no differing pixel, so it
stays a violation. If more than 10% of the compared area is left out, that
alignment is indeterminate ("too many pixels lie between ink and paper").
Otherwise two regions differ when their ink masks differ at enough of the
remaining pixels, and if not it is a violation: "regions <a> and <b> differ
only in colour". If either alignment is a violation, the pair is a violation;
otherwise, if either is indeterminate, it is indeterminate.

A claimed `colour-alone` declares `cues` and `distinct`, and every case must be
covered by a group at each width (1280 and 375). A group counts only at the
widths all its regions are drawn at.

### Focus visible

Check `focus-visible/ring`, at each focus stop in scope. The runner captures
the stop's box (a label's box for an element with no box of its own, such as an
off-screen native input) grown by the largest outline offset plus width plus
4 px (at least 8 px), while focused and again while focused with every outline
suppressed (an injected style removes all outlines, so focus and anything
focus moves, such as a link revealed on focus or a sibling pushed down a line,
stay as they are); the changed pixels are those that differ by 3:1 between the
two. Only a stop with no outline source is compared with the page at rest.

- The outline sources are the element, its labels and the `::before` and
  `::after` of each, whose computed `outline-style` is not `none` and
  `outline-width` is at least 1 px.
- No source and no changed pixel (against the page at rest) is a violation ("no focus indicator"). No
  source but changed pixels is indeterminate: an indicator is drawn that
  computed style does not describe, so clipping cannot be decided. An
  `outline-style: auto` source is indeterminate, because the browser draws it
  with its own geometry.
- For a source, the centreline of its outline band (its box grown by offset plus
  half the width) is sampled per px along each side, leaving a corner zone of
  offset plus width plus the largest border radius at each end (a side shorter
  than its zones is sampled at its midpoint). The source passes when at least
  95% of the samples on every side are visible; a sample is visible when its
  pixel is changed, or, for a source that is not a pseudo-element and has a
  non-negative outline offset, when the focused pixel
  matches (within 1.05:1) the outline's computed colour composited over that
  pixel with the outlines suppressed, and that colour composited over the surface behind the
  element reaches 3:1 against that surface
  (its ancestors' `background-color` from its parent upward, over the canvas;
  none when a `background-image` or an unresolvable colour is on the walk, and
  then only changed pixels count). A side also needs at least half of its
  samples changed between the two focused captures ("changed on focus …
  against the focused page without outlines"), so a ring hidden by content of its own
  colour fails. A sample outside the page counts as not changed. The check passes when any source passes. This
  covers an absent, a under 3:1, a clipped and a covered ring; a violation names
  the element, the sides and their shares.
- An element drawn in more than one box (an inline element wrapped onto several
  lines) has its outline sampled around each box, one per client rectangle.
  The browser joins boxes whose outlines overlap into one outline, so a sample
  is skipped when the outer edge of the outline it stands for (half the width
  further out) lies inside another box's outline (that box grown by offset plus
  width, and by the outline's border radius, at most half the smallest side of
  any box, where the browser rounds the inside corners of the joined outline),
  and a side with no samples left is not judged. A source with no side left to
  judge is indeterminate. Every box must pass,
  and a message names the line, such as "line 2 bottom side 40%".

### Forced colours

The family runs in the light and the dark palette, at 1280 px and 375 px, and
decides each under its palette. Every control boundary, state mark, focus ring
and graphic a page guarantee promises must stay visible against its background,
and every declared state, including a state held by one element of a fixture,
must still look different from the others.

- `forced-colours/fields`: the field boundary rule of
  `non-text-contrast/fields`, in forced colours, including `field-boundary`.
- `forced-colours/regions`: the drawn rule, in forced colours, at the widths a
  region's `widths` lists, or at both widths without it. A graphic drawn
  with a mask or a background colour is lost to the forced palette, and a fixed
  colour can be indistinguishable from a system colour fill.
- `forced-colours/focus-ring`: the ring rule of `focus-visible/ring`, at each
  focus stop.
- `forced-colours/distinct`: like `colour-alone/distinct`, with the same height and
  text rules and the same alignment and blank columns, but two regions differ when enough pixels differ by 3:1 as
  rendered. Otherwise it is a violation: "regions <a> and <b> look the same in
  the <palette> palette". A claimed `forced-colours` whose cases include a
  declared state declares `distinct` covering each such state at each
  width (1280 and 375), a group counting only at the widths all its regions are
  drawn at.

### Reduced motion

Check `reduced-motion/animations`, under the reduce preference, after the fonts
are ready, at rest, and after each hover and each focus. Every animation or
transition (`document.getAnimations()`, plus those recorded as they started)
whose target is in scope and whose active duration exceeds 1 ms, an infinite one
included, is a violation. It names the element, the kind (a CSS transition and
its property, or a CSS animation and its name) and the duration. A transition
that only exists under `prefers-reduced-motion: no-preference` passes.

## Declaration

Every component page static and public in styles declares its claims in a required `accessibility` front
matter field. Any other component page may declare it too; it is optional there, and
once declared it is validated and evaluated like a static page's, on the
fixtures in `fixtures/<slug>/`. No other kind of page may. The claims of an
interactive page cover what its fixtures show, the styling of each state the
fixtures hold; the behaviour that moves between states is verified by the
page's `.feature` file. A fixture of a page whose styles implementation is
internal is rendered with the page's internal stylesheet,
`dist/internal/<slug>.css`, linked after the CSS modules the fixture needs, so
every family measures the styled component. The example below is one page's
declaration.

```yaml
accessibility:
  states:
    - id: current-step
      fixture: default
      selector: '.pathable-step-indicator__segment--current'
  regions:
    - id: check-mark
      fixture: checked
      selector: '.pathable-checkbox__label'
      pseudo: before
      inset: 2
      hide: image
    - id: empty-box
      fixture: default
      selector: '.pathable-checkbox__label'
    - id: checked-box
      fixture: checked
      selector: '.pathable-checkbox__label'
  families:
    name-role-state:
      cases: [default, checked, current-step]
    keyboard:
      cases: [default]
      focus-order:
        default: ['#first', '#second']
    non-text-contrast:
      cases: [checked]
      regions: [check-mark]
    colour-alone:
      cases: [checked]
      cues:
        checked: A check mark inside the box.
      distinct:
        - [empty-box, checked-box]
    reflow:
      cases: [default]
    text-contrast:
      not-applicable: The component draws no text.
    # ... every other family in the closed list
```

- `states` (optional) name a state held by one element of a fixture. The
  `fixture` must exist as `fixtures/<slug>/<fixture>.html` and the `selector`
  must match exactly one element in it. A case that names a state is checked
  only on that element and its descendants.
- `regions` (optional) name areas the pixel checks measure. They have the same
  fields and rules as states, plus four optional keys: `pseudo` (`before` or
  `after`) measures that pseudo-element's box instead of the element's, `inset`
  (a finite number of px; negative grows the box) shrinks the box on every side,
  and `hide` (`element`, the default, `image` or `outline`) says what is suppressed to
  find what the region draws (see [the drawn rule](#non-text-contrast)), and
  `widths` (a non-empty list of 1280 and 375, without repeats) limits the region
  to those viewport widths, the widths the region families run at; without it a
  region is drawn at both. A state accepts none of the four.
- `field-boundary` (optional) is a CSS selector for an element that draws the
  boundary of the text-entry fields inside it, such as a bordered wrapper around
  a borderless input with a prefix or suffix. The selector must name the
  element that the page's own guarantees say draws the field's boundary, for
  example a group guarantee that gives the wrapper the border and the input
  none. The runner's guard is mechanical (a field with a border of its own is
  measured itself); that the match is the right element is a review rule. It
  applies to `non-text-contrast/fields` and
  `forced-colours/fields` (see [Non-text contrast](#non-text-contrast)).
- `families` (required) holds every family of the closed list once. An entry is
  either a claim with `cases`, or `not-applicable` with a reason. A claim may
  add `focus-order` (`keyboard`), `cues` and `distinct` (`colour-alone`),
  `regions` (`non-text-contrast` and `forced-colours`) and `distinct`
  (`forced-colours`). A family's `regions` lists region ids; `distinct` lists
  groups, each a list of at least two region ids whose regions must look
  different from one another.

### Validation

The shape of a declaration is the page declaration schema's, in
`@pathableai/component-pages` (`components/declaration.mjs`): its keys, the
families and their entries, region keys and widths, ids, `cases`, `distinct`,
`cues` and the `field-boundary` that needs a family measuring it. Read the
schema for those rules and the exact messages; this guide does not restate
them.

The component page check and the runner share one validator
(`scripts/component-docs/claims-declaration.mjs`), which calls the schema and adds
the rules that read the fixtures and the page's history. The runner fails
before running anything when it reports an error. The rules that stay in the
validator are:

- `field-boundary` is not a valid selector, or matches no element inside the
  fixture's own markup (not `html` or `body`) that is the nearest match around
  a text-entry field in any fixture of the component;
- a case names neither a fixture of the component nor a declared state (a
  region id is not a case);
- a state or region has an id equal to a fixture name, a missing fixture, or a
  selector that is empty, invalid or matches zero or several elements in that
  fixture;
- a family lists a region that no case measures: a case measures a region when
  it is the whole fixture of the region, or a state whose element is or
  contains the region's element ("region <id> is never measured");
- a `distinct` group has regions that share no width in `widths` ("its regions
  share no width"); a group runs only at the widths all its regions are drawn
  at;
- a claimed `colour-alone` has no `distinct`, or a claimed `forced-colours`
  whose cases include a declared state has none, or a case they need covered
  is not, at each width (1280 and 375): a covering group holds a region of the
  case's fixture, and for a state case a region whose element is the state's
  element or inside it, and counts only at the widths all its regions are drawn
  at. The error names the missing widths when the case is covered at another;
- a declaration or claimed family on the base is removed or turned off on the
  head (the history check).

## Results and report

Each row of a run has a component, fixture, state, condition, family, checker,
result and detail. The result is one of:

- `pass`: the check ran and found nothing.
- `violation`: the check found a fault; the detail names the element.
- `indeterminate`: the check could not decide, because a condition did not
  take effect, axe was incomplete, or a measurement could not be decided (a
  colour or region the check cannot resolve). It fails the run.
- `not-applicable`: the family is marked not applicable; the detail is the
  reason. It never fails the run.
- `not-enrolled`: the page declares no claims. A run never reports one: a
  static page with no declaration is a declaration error, which fails the run
  before anything is checked, and the release gate refuses the row.

The run exits 1 on any declaration error, removed declaration, violation or
indeterminate result. It prints one line to stderr for each, a summary line to
stdout, and a Markdown summary to the job summary in CI. It writes a JSON
report to `harness/.cache/claims-report.json`, or to the path in
`FIXTURES_CLAIMS_REPORT`, holding the `scope` (the engine, Chromium only, and
a statement that the checks claim nothing about Firefox, Safari or any other
browser engine), the tool versions (`tools`), the `conditions`, the forced
colours `palettes` used, the `shard` (null unless the run was one shard or the
declarations run, below), the `base`, the `targets`, the `declarationErrors`,
the `removed` declarations, the `affected` set (null unless the run was given
one with `--affected`, below) and the `results`.

## Running the checks

Build the styles first, from the repository root:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/harness test:claims
pnpm --filter @pathableai/harness check:claims:sharded --base origin/main
```

`check:claims:sharded` is the command for a full local run: it does the work of
`check:claims` as [parallel shards](#sharded-run-on-one-machine). Use
`check:claims` itself for one fixture, one component or one shard.

`test:claims` runs the runner's own tests, every `harness/claims*.test.mjs`
file;
the harness's general `test` script leaves them out, so in CI they
run only in the `accessibility-claims-declarations` job. Those tests start a browser only
on scratch pages: the test over the real repository checks that every static
page declares its claims, from the pages alone, and the browser run over every
static page is `check:claims`'s alone. `check:claims` takes optional
targets before or after `--base`:

| Run              | Command                                                               |
| ---------------- | --------------------------------------------------------------------- |
| One fixture      | `pnpm --filter @pathableai/harness check:claims <slug>/<fixture>`     |
| One component    | `pnpm --filter @pathableai/harness check:claims <slug>`               |
| The enrolled set | `pnpm --filter @pathableai/harness check:claims`                      |
| Base comparison  | add `--base origin/main` (CI uses `origin/<the pull request's base>`) |

Without a target it covers every static page and every interactive page that
declares claims; a static page that declares nothing is a declaration error. Without `--base`, no declaration is compared and
the output says so; a full history (not a shallow clone) is needed for it. The base
pages are read with `readPagesAt` of `@pathableai/component-pages` (the same error
policy as the head read); a malformed base page, or a base ref with no
`components/pages/` folder, is an error and the check exits non-zero. An
unknown component or fixture is an error.

### Sharded run

`CLAIMS_SHARDS` in `harness/claims.mjs` splits the browser conditions into
named groups, so that every condition is in exactly one shard: `width-1280`,
`width-375`, `reflow-and-motion`, `text`, `forced-colours-light` and
`forced-colours-dark`. Three options split a run:

| Run               | Command                                                                             |
| ----------------- | ----------------------------------------------------------------------------------- |
| One shard         | `pnpm --filter @pathableai/harness check:claims --shard <id>`                       |
| Declarations only | `pnpm --filter @pathableai/harness check:claims --declarations-only [--base <ref>]` |
| Merge the reports | `pnpm --filter @pathableai/harness merge:claims <report.json> …`                    |

`--shard <id>` plans as usual and runs only the work of that shard's
conditions, in one browser. Its report names the shard in `shard`, lists only
that shard's `conditions` and holds the plan rows (`not-applicable`) as well
as the shard's results. `--declarations-only`
checks the declarations, and with `--base` the removed ones, starts no browser
and writes a report with no results and `shard` set to `declarations`; it
exits 1 on any declaration error or removed declaration. The two options
cannot be used together, and an unknown shard id is an error.

`merge:claims` reads the shard reports and the declarations report and writes
one report (to `harness/.cache/claims-report.json`, `FIXTURES_CLAIMS_REPORT`
or `--out <path>`) with the shape and results of an unsharded run: the plan
rows first, then the results in the order of the conditions. It takes the
`base` and the removed declarations from the declarations report. It exits 1,
and prints why, when there is no declarations report or more than one, a condition is in no
report or in two, the plan rows,
declaration errors, targets or scope differ between reports, two reports
compare different bases, the tool versions differ, or a report cannot be read;
it also exits 1 on any declaration error, removed declaration, violation or
indeterminate result, as the unsharded run does. Every report must hold the
same `affected` set, and the merged report carries it. When the set's mode is
`none`, the declarations report alone is merged (no shard ran, and the merged
`conditions` are empty) and a shard report is an error.

### Sharded run on one machine

`pnpm --filter @pathableai/harness check:claims:sharded [--base <ref>]` starts
every shard and the declarations run at the same time, each in its own process,
then merges their reports. `--base` goes to the declarations run. The merged
report, at `harness/.cache/claims-report.json` or `FIXTURES_CLAIMS_REPORT`,
holds the same results as an unsharded run with the same arguments, and the command
exits 1 in the same cases, or when a run or the merge fails. It takes the same
targets as `check:claims`, and refuses `--shard`, `--declarations-only` and
`--affected`.

Each output line starts with the id of its run. At the end the command names
each run that failed, with the `check:claims` command that runs it alone, such as
`check:claims --shard text`. It never retries. Running a shard alone
overwrites the merged report with that shard's, unless `FIXTURES_CLAIMS_REPORT`
names another path. The reports of the last sharded run stay in
`harness/.cache/claims-report.json.shards/`, so `merge:claims` can merge them
again with a shard's new report in place of its failed one.

On 4 vCPUs it takes about 23 minutes (10,844 results, measured on 2026-12-26),
against 66 minutes for an earlier single-process run of 10,444 results. Both
grow with each component. The shards use every vCPU, so run nothing else heavy beside them.

### Affected components

On a pull request CI runs the browser conditions only for the enrolled
components the change affects. `harness/claims-affected.mjs`
(`pnpm --filter @pathableai/harness affected:claims`) chooses them and writes
`{ mode, reason, components }` to `harness/.cache/claims-affected.json`, or to
`FIXTURES_CLAIMS_AFFECTED`:

| Mode   | Meaning                                                                    |
| ------ | -------------------------------------------------------------------------- |
| `all`  | Every enrolled component runs; `reason` says why.                          |
| `some` | The listed `components` run, each with the `reasons` that selected it.     |
| `none` | No claims input changed: only the declarations run, with no browser shard. |

Every enrolled component runs (`all`) when:

- a changed path is under `harness/`, or is `fixtures/package.json`,
  `pnpm-lock.yaml`, `pnpm-workspace.yaml`, anything under `patches/` or
  `.github/actions/setup/`, or is `.node-version` or
  `.github/workflows/ci-full.yml`;
- the comparison of the two builds cannot be made: the base or head
  `dist/css/manifest.json` is missing or unreadable, a module was added or
  removed, or a module's compiled CSS file is missing from a build;
- an internal stylesheet `dist/internal/<slug>.css` differs between the
  builds and no enrolled interactive page owns it (the slug is the file's base
  name);
- a served asset differs between the builds: the harness also serves `fonts/`
  and `img/` from the styles package root, and any fixture may load them, so
  a file added, removed or differing in bytes under either folder selects
  every component, with a reason such as
  `served asset img/sprite.svg changed, which any fixture may load`;
- the run is a push to `main`, a manual run or a merge-queue merge group,
  which always check every enrolled component.

The comparison takes the `@pathableai/styles` package roots of a build of the
base and a build of the head
(`affected:claims --base <ref> --base-styles <dir> [--head-styles <dir>]`; the
head defaults to `packages/styles`). Otherwise a module has changed when its
compiled CSS file differs in bytes between the two (`shared-*` modules are
ordinary modules). An enrolled component is affected when:

- a fixture of it loads a changed module, taking the modules each fixture
  needs (`modulesFor`: the owners of its classes, what they require, `base` and
  `utilities`) from both manifests;
- its page, `components/pages/<slug>.md`, changed;
- for an interactive page, its internal stylesheet `dist/internal/<slug>.css`
  differs between the two builds; or
- a path under `fixtures/<slug>/` changed.

A component lists every reason that applied, such as
`module alert changed (loaded by alert/default.html)`, `component page changed`
or `fixture folder changed`. When none applies, the mode is `none`. The
declarations run still checks every declaration and removed declaration.

`check:claims --affected <file>` reads that file. Mode `some` targets its
components, `all` targets every static page and every interactive page that
declares claims, and `none` is accepted only with
`--declarations-only`; combining `--affected` with explicit targets is an
error. The report's `affected` field holds the set, and the summary names the
affected components and their reasons, or why every component ran.

### In CI

`ci-full.yml` first runs `accessibility-claims-affected`, which chooses the
[affected components](#affected-components): on a pull request it builds the
styles at the base commit in a separate worktree and at the head, and on any
other event it selects every enrolled component without a build. It then runs
`accessibility-claims-declarations` (the
runner tests, then `--declarations-only`, with `--base` on a pull request and
a full history), an `accessibility-claims (<shard>)` job for each shard, each
in its own browser and without a base (skipped when nothing is affected), all
given the chosen set with `--affected`, and `accessibility-claims-report`,
which merges every report and uploads the single `accessibility-claims-report`
artifact. The merge job runs even when a shard failed, so the artifact and the
job summary hold what was found; a shard whose report is missing fails it. The
jobs run on a pull request that changes the claims' inputs, on every manual
run and merge-queue merge group, and on every push to `main`. A push to `main` runs only the claims jobs, as
a backstop: nothing blocks the push. See
[Git workflow](../engineering/git-workflow.md#ci-checks).

Tests read pages from the folder in `CLAIMS_COMPONENTS_ROOT` and fixtures from
the folder given with `--fixtures <dir>`; the harness passes it to the fixture
reader.

## Release evidence

Every release runs the claims check, without `--base`, on the commit it
publishes, before anything is published. The release refuses, publishes no
package and exits non-zero when:

- the check exits non-zero;
- it writes no report (an earlier report is deleted first, so a stale one
  never counts) or the report is not valid JSON or has no results;
- the report lists a declaration error or a removed declaration;
- any result is other than `pass` or `not-applicable`, so a `not-enrolled`
  row is refused;
- a static component page is missing from the results;
- a component has a `not-enrolled` row and any other row.

The gate blocks the whole publish, including `@pathableai/react`. When it
passes, the report, unchanged, is attached to the `@pathableai/styles` GitHub
release as `accessibility-claims-report.json`. The consumer entry point of that
version links to the asset, and the attach step fails if the uploaded asset's
download URL differs from that link once percent-encoding is decoded. The
upload and that check are tried up to three times, with a pause between
attempts, before the step fails.

When the attach step still fails after a publish, repair it by running the
Release workflow by hand (`workflow_dispatch`) with the published
`@pathableai/styles` version. The repair run checks out that version's tag,
builds, runs the same gate as a release and attaches the report. It refuses a
version that is not plain semver or differs from the checked-out package, and
it never publishes.

## Enrolling a component

A new static page enrolls when it is added, in the same pull request. An
interactive page enrolls by declaring `accessibility` and, from then on, cannot
take it back.

1. Add the `accessibility` field to the static page's front matter, with every
   family claimed or marked not applicable, and any `states` the claims need.
   Add the `<!-- accessibility -->` placeholder as the last block of
   `## Guarantees`.
2. Make sure a fixture shows every declared state. Add a choice to a fixture
   if one is missing, and mirror it in the folder's `.jsx` React example when
   the folder has one.
3. Declare a box region large enough to hold the boundary as drawn in every
   condition, for example grown by the forced colours outline band (`inset: -4`
   for checkbox), and a mark region inside the box with `hide: image`. Declare a ring
   drawn as an outline, such as a forced colours ring around text, as its own
   region with `hide: outline`. The
   regions of a `distinct` group must be the same height and have the same text.
4. Run `check:claims <slug>` and read each violation and indeterminate result.
5. Fix the cause in the CSS or the fixture's markup, as the page and fixtures
   are the specification. When the cause is shared CSS, stop, file its own
   issue and order it before every component it blocks. Do not narrow the
   declaration, add an exception or mark a family not applicable to get a
   pass. When a fix departs from USWDS,
   add an entry to the [component's deviation register](../../packages/styles/deviations/README.md)
   and cite its id in the SCSS.
6. Add to The consumer owns what the claims leave to the application.
7. Run `check:claims:sharded --base origin/main` and the component page checks, then
   open the pull request. CI requires the claims jobs (`accessibility-claims-affected`,
   `accessibility-claims-declarations`, `accessibility-claims (<shard>)` and
   `accessibility-claims-report`) through
   `CI result`.
