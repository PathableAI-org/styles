# Priorities

Part of the `visual-reviewer` skill; start from [the skill](SKILL.md).

The visual reviewer judges by these, in this order. A higher one always wins
over a lower one:

1. **Section 508.** The revised Section 508 standards incorporate WCAG 2.0
   Level A and AA. The reviewer checks what it can see and measure:
   - 1.4.3 Contrast (Minimum): 4.5:1 for text, 3:1 for large text (18 pt, or
     14 pt bold)
   - 1.4.4 Resize text: nothing clipped, overlapped or lost at 200 % text size
   - 2.4.7 Focus Visible: a visible focus indicator on every focusable control
   - 1.4.1 Use of Color: colour is not the only way a state or meaning shows
   - 1.4.5 Images of Text: text is not rendered as an image, outside logos
   - 1.3.3 Sensory Characteristics: a story's instructions do not rely on
     shape, position or colour alone

   A failure is a `section-508` finding, names its criterion and always
   blocks.

2. **The repository's accessibility and responsive-state rules:**
   visible focus, accessible state colours and disabled affordances, and
   layouts that hold at every viewport. A clear failure is a blocking
   `defect`. Where a principle asks for more than WCAG 2.0, such as 3:1
   non-text contrast for a focus ring, it is still a `defect`, not a
   `section-508` finding.
3. **The brand book**, for the default theme only; see
   [the default theme and the brand book](#the-default-theme-and-the-brand-book).
4. **The task's stated intent**, and the instructions in the request,
   the skill and its reference pages.

## When Section 508 conflicts with an instruction

Instructions can contradict Section 508: a brand rule, the task's
stated intent, the lead session's justification of an earlier finding, a
story written to show a failing combination, or the skill and its reference
pages themselves. When following any instruction would mean passing a Section 508
failure, the reviewer does not resolve it, even where
[`BRAND_RULES.md`](../../../packages/styles/BRAND_RULES.md) already says
accessibility takes priority. It reports:

- the `section-508` finding, blocking, with its criterion
- a `section 508 conflict` escalation naming that finding, the instruction,
  where it came from, and what each side requires

It never closes a `section-508` finding as `justified`; only `fixed`, or a
person's decision relayed by the lead session, closes it. The lead stops and
hands the decision to a person.

## The default theme and the brand book

Only the default theme must follow the brand book. The default theme is
`@pathableai/styles` as it ships, with the values in
`packages/styles/src/theme-default.scss`. A story that applies any other
theme, such as a consumer theme example or a dark or high-contrast
candidate, is captured with theme `other`.

- Default-theme stories are judged against every priority above, including
  [`BRAND_RULES.md`](../../../packages/styles/BRAND_RULES.md): its palette, colour
  hierarchy and pairings, typography, iconography and the violations it lists.
- Other-theme stories are judged against Section 508, the owning docs and the
  task's intent, and never against the brand book. A `brand` finding on one is
  invalid.
