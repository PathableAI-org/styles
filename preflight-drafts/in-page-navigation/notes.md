# In-page navigation: draft behaviour specification notes (#1185)

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

Draft only. Nothing here is in the repository. Files:
`in-page-navigation.feature`, `fixtures/default.html`, `fixtures/nested.html`.

## Summary

In-page navigation is a `nav` named by its "On this page" heading. It holds a
list of fragment links to the page's section headings. The link to the
section being read has `aria-current="location"`. The specification covers:
the first link being current at first; following a link by pointer and by
Enter, which makes that link current, moves focus to the section heading and
sets the page's fragment; a subsection link; Tab order through the links; and
scroll-spy, expressed as DOM state through the approved S20, `I scroll to
the {string} heading`. Its invariants are at most one current link, every
link leading to an element on the page, and `focus is not lost`. No existing
step talks about links, so it uses the approved S10, S11 and S17 to S21.
Scrolling itself (smooth, offset) stays a recorded deviation. The draft
renders the list on the server from consumer-given sections instead of
USWDS's browser-side heading scan, so the nav reads correctly before
hydration.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

The APG has no in-page navigation pattern. The references are USWDS, WAI-ARIA
1.2 `aria-current` and the APG landmark guidance.

- **`aria-current="location"`, not `usa-current`.** USWDS marks the current
  link only with a class. Reason: assistive technology reads the attribute,
  and the styles can key on it. It is the ARIA value for the current item in
  a set that shows position within a page.
- **The links come from props, not from a scan of the headings.** USWDS's script
  reads `h2 h3` in `main`, builds the list, injects an `a.usa-anchor` into each
  heading and generates ids. Reason: server-rendered markup that is complete
  before hydration (the pre-hydration rule in #1169), no injected markup
  (which the markup contract would reject) and stable ids.
- **The "On this page" heading is not focusable.** USWDS gives it
  `tabindex="0"`. Reason: a tab stop that does nothing. The nav takes its name
  from the heading through `aria-labelledby` (ARIA rule 1: no `aria-label`
  that repeats visible text).
- **Focus moves to the heading on pointer as well as on Enter.** USWDS moves
  focus only in its Enter handler. Reason: one rule, and the next Tab continues
  in the section in every browser. The consumer's headings carry
  `tabindex="-1"` in the fixtures. Whether the consumer or the component adds
  it is a decision for the page.
- **No `aside`.** USWDS's root is an `aside`. Reason: the harness and most
  pages put the component inside `main`, and axe's
  `landmark-complementary-is-top-level` fails an `aside` nested in `main`.
- **Instant scroll with no offset; no `data-*` configuration.** USWDS scrolls
  smoothly less `data-scroll-offset` and reads its options from `data-*`
  attributes. Reason: how the page scrolls is viewport behaviour, and the
  options become props, so the fixtures hold no `data-*`. Smooth scrolling
  under `prefers-reduced-motion` should be off in any case.
- **Scroll-spy follows the top of the viewport**, specified through the
  approved scroll step (S20). USWDS uses an IntersectionObserver with
  threshold 1, and the last fully visible heading wins, so on a short page
  the last section is current at load. The draft's rule is that the current
  link belongs to the last section whose heading is at or above the top of
  the viewport, or to the first section when none is.
- **Hidden below tablet width.** USWDS hides the nav below `tablet`. That is
  layout, so no scenario observes it.

## Fixture states

| State | File | Status | Client-only (#1576)? |
| --- | --- | --- | --- |
| default (4 sections, first link current) | `fixtures/default.html` | drafted | No |
| nested (sections with subsections, first link current) | `fixtures/nested.html` | drafted | No |

- A state with another link current (after following or scrolling) is reached
  only on the client unless React exposes the current section as a prop
  (`defaultCurrent`, `current` and `onCurrentChange`, which the
  `-controlled` target assumes). With the prop, a server render can produce
  any current link, so no state is client-only, and the markup contract needs
  no extra fixture: the attribute names are the same. **If React does not
  expose the prop**, a fixture with a non-first current link (for example
  `current-apply.html`) must be added and declared client-only.
- Root and content (approved): the root `pathable-in-page-navigation` is a
  container that holds both the `nav` and the consumer's content
  (`__content`), with no `aside`. That follows USWDS's
  `usa-in-page-nav-container`, and the fragment links and scroll steps need
  the target headings on the page.
- Both fixtures pass `html-validate` and Prettier (repository configuration,
  run from the scratchpad). No `style` attribute is needed. The content is
  long enough (four paragraphs a section) that the third heading can scroll
  to the top at 720 px high. Check this once the CSS exists.

## New steps

All approved, with the wording of the #1582 gap list; they are delivered by
the follow-up harness issue (a child of #1169) that this component waits for.
`element` = `link`, `field` or `heading`.

| # | Pattern | Kind | Meaning | Walk takes it? |
| --- | --- | --- | --- | --- |
| S17 | `I follow the {string} link` | action | The user presses the link whose accessible name is exactly the given text with a pointer. Fails when no such link or several are on the page. | No (approved: scenario-only). |
| S11 | `I press {key} on the {string} {element}` | action | The user moves focus to the one link, field or heading whose accessible name is exactly the given text, then presses the key. As for the button form, that element counts as the one that had focus for `focus is not lost`. Used here as the link form. | No. |
| S10 | `focus is on the {string} {element}` | assertion | The focused element is the one link, field or heading whose accessible name is exactly the given text. Used here as the link and heading forms (role `heading` for the latter). | n/a |
| S18 | `the {string} link is current` | assertion | The link whose accessible name is exactly the given text has an `aria-current` attribute whose value is not `false`. | n/a |
| S18 | `the {string} link is not current` | assertion | That link has no `aria-current` attribute, or has `aria-current="false"`. | n/a |
| S21 | `at most one link in the {string} navigation is current` | assertion | Inside the one element with the role `navigation` whose accessible name is exactly the given text, at most one link has an `aria-current` value other than `false`. Fails when no such navigation or several exist. | n/a (invariant) |
| S21 | `every link in the {string} navigation points to an element on the page` | assertion | Every link inside that navigation has an `href` that is a fragment (`#id`), and exactly one element in the document has that id. | n/a (invariant) |
| S19 | `the page's fragment is {string}` | assertion | The fragment of the page's current URL, with its `#`, is exactly the given text. | n/a |
| S20 | `I scroll to the {string} heading` | action | The page scrolls, instantly, so that the top of the heading whose accessible name is exactly the given text is at the top of the viewport (or as near as the page's height allows). The step then waits two animation frames, so that scroll and intersection observers have run. | No: the walk does not scroll. |

A planted fault that each step must catch: a link with `aria-current` on the
wrong item, a heading that never takes focus, a fragment that is never set,
and a current link that does not follow scrolling.

## Walk

- **Alphabet at 1280 px:** there is no button with `aria-expanded` or
  `aria-pressed`, so the alphabet is Enter, Space, Tab and Shift+Tab: 4
  actions. Tab then Enter follows a link, so the walk does reach "follow a
  link" states. Space scrolls the page by a screen, which can move the current
  link by scroll-spy, and the invariants must hold there too, which is useful.
- **Narrow walk:** not needed. The nav is not shown below tablet width.
- **Covered only by scenarios:** pointer following, the fragment, focus on the
  heading after following, the exact current link after scrolling, and the
  nested example's subsection link.
- **Cost:** 4 + 16 + 64 = 84 sequences per example, 168 for both: about 2 to 3
  minutes at the accordion's React rate, plus 6 scenarios. About 4 minutes per
  job. Adding `I follow` for each fragment link (4 links in default, 6 in
  nested) would make it 8 + 64 + 512 = 584 and 10 + 100 + 1000 = 1110
  sequences: about 17 to 25 minutes, over the 20-minute soft budget. Do not add
  link actions to the alphabet.

## Markup-contract risks

- **Injected anchors or `data-enhanced`** (a USWDS port) fail: the class
  `pathable-in-page-navigation__anchor` and the `data-*` names are in no
  fixture.
- **A current class** (`pathable-in-page-navigation__link--current` or
  `usa-current`) fails unless a fixture holds it. The draft uses only
  `aria-current`, which the fixtures hold.
- **`tabindex` on headings** set at runtime is not checked by the contract
  (it checks only classes and `role`, `hidden`, `aria-*` and `data-*` names), so a
  runtime `tabindex` passes. That is fine, but the fixtures model it as
  consumer-written.
- **Consumer content inside the root** is checked by the contract. Any class
  on it in a story (such as `pathable-prose`) must also be in the fixtures, or
  the story must use plain markup.
- **The fragment in the harness:** the harness loads the Storybook
  `iframe.html` directly, so `location.hash` is the story page's. A router
  that intercepts hash changes in the story would break the fragment step.
- **Following the last link:** at the end of the page the last heading cannot
  reach the top, so scroll-spy would make the previous link current. The
  draft avoids that case. The rule should say that following a link makes it
  current until the user scrolls.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
in-page-navigation.feature:1: @target:react-in-page-navigation names no declared target
in-page-navigation.feature:1: @target:react-in-page-navigation-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs in-page-navigation.feature` reports 27
undefined steps (each one an approved new step) and 0 ambiguous:

```text
in-page-navigation.feature:49: undefined step "the "Eligibility" link is current": it matches no registry entry
in-page-navigation.feature:50: undefined step "the "Documents to bring" link is not current": it matches no registry entry
in-page-navigation.feature:51: undefined step "the "How to apply" link is not current": it matches no registry entry
in-page-navigation.feature:52: undefined step "the "How to appeal a decision" link is not current": it matches no registry entry
in-page-navigation.feature:56: undefined step "I follow the "How to apply" link": it matches no registry entry
in-page-navigation.feature:57: undefined step "the "How to apply" link is current": it matches no registry entry
in-page-navigation.feature:58: undefined step "the "Eligibility" link is not current": it matches no registry entry
in-page-navigation.feature:59: undefined step "focus is on the "How to apply" heading": it matches no registry entry
in-page-navigation.feature:60: undefined step "the page's fragment is "#in-page-navigation-default-apply"": it matches no registry entry
in-page-navigation.feature:64: undefined step "I press Enter on the "Documents to bring" link": it matches no registry entry
in-page-navigation.feature:65: undefined step "the "Documents to bring" link is current": it matches no registry entry
in-page-navigation.feature:66: undefined step "the "Eligibility" link is not current": it matches no registry entry
in-page-navigation.feature:67: undefined step "focus is on the "Documents to bring" heading": it matches no registry entry
in-page-navigation.feature:68: undefined step "the page's fragment is "#in-page-navigation-default-documents"": it matches no registry entry
in-page-navigation.feature:72: undefined step "I follow the "Proof of income" link": it matches no registry entry
in-page-navigation.feature:73: undefined step "the "Proof of income" link is current": it matches no registry entry
in-page-navigation.feature:74: undefined step "the "Documents to bring" link is not current": it matches no registry entry
in-page-navigation.feature:75: undefined step "the "Eligibility" link is not current": it matches no registry entry
in-page-navigation.feature:76: undefined step "focus is on the "Proof of income" heading": it matches no registry entry
in-page-navigation.feature:80: undefined step "I scroll to the "How to apply" heading": it matches no registry entry
in-page-navigation.feature:81: undefined step "the "How to apply" link is current": it matches no registry entry
in-page-navigation.feature:82: undefined step "the "Eligibility" link is not current": it matches no registry entry
in-page-navigation.feature:87: undefined step "focus is on the "Eligibility" link": it matches no registry entry
in-page-navigation.feature:89: undefined step "focus is on the "Documents to bring" link": it matches no registry entry
in-page-navigation.feature:91: undefined step "focus is on the "Eligibility" link": it matches no registry entry
in-page-navigation.feature:95: undefined step "at most one link in the "On this page" navigation is current": it matches no registry entry
in-page-navigation.feature:99: undefined step "every link in the "On this page" navigation points to an element on the page": it matches no registry entry
in-page-navigation.feature:1: @target:react-in-page-navigation names no declared target
in-page-navigation.feature:1: @target:react-in-page-navigation-controlled names no declared target
exit 1
```
