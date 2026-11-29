# Visual review

This document describes the visual review subagent: an agent with a clean
context, running on `opus` at `high` effort, that looks at screenshots of what
the local commits of a delivery issue render, before and after the change, and
judges whether every visible difference is intended, described and free of
defects. It owns when a visual review runs, what it captures, how it judges,
its findings and its reply. The `visual-reviewer` skill supplies the
procedure.

[Code review](code-review.md) owns the review of the code itself.
[The verification harness](verification-harness.md) owns claims and their
evidence. [Git workflow](git-workflow.md) owns the review that a person
applies.

The code reviewer reads the diff and can only infer what it renders. The visual
reviewer looks at the rendered result, as a person reviewing the pull request would, and replies to the lead
session with what it saw. There is no gate: the lead answers every finding.

## When a visual review runs

A visual review runs in a review round whose diff can change what the
compiled `@pathableai/styles` CSS renders, at every tier. The capture knows
nothing about Storybook. The no-build gate admits only these paths:

- the styles package source, its fonts, images and build scripts (its tests
  and the token lint excluded)
- its package manifest, when a dependency, a peer dependency, a render dev
  dependency (`sass`, `@uswds/uswds`, `@fontsource/*`, `postcss`,
  `postcss-selector-parser`) or the build script changed
- `pnpm-lock.yaml`, when the resolved closure of the `packages/styles`
  importer changed
- fixture HTML in `fixtures/`

Component pages, the component-docs generator, generated docs pages, Storybook
configuration and `@pathableai/react` never lead to a capture, and neither do
tests, check scripts, lint configuration, contributor docs and other
dev-only dependencies. Everything else ends `not-required` without building.

[`scripts/visual-capture/classify.mjs`](../../scripts/visual-capture/classify.mjs)
owns the exact rule and its list of paths. The lead session never judges by
hand. In the review round it runs:

```sh
node scripts/visual-capture.mjs --base <base SHA> --head <head SHA> --classify
```

This builds nothing and takes about a second. Exit 0 means a visual review is
required; exit 3 means it is not. The lead quotes the verdict line in the round
summary. On `not-required` the lead records the verdict and stops: it runs no
capture and starts no reviewer, except for
[visual-only styles work](git-workflow.md#visual-only-styles-work), where it
still runs the capture (which writes a `not-required` manifest) and starts the
reviewer, as below.

Otherwise the lead runs the capture in the background with explicit `--base`
and `--head`, and owns it: the visual reviewer never runs the script. The
capture can end early, and writes a manifest `verdict`:

| Verdict            | Meaning                                                                                                                                               | What the lead does                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `not-required`     | No changed path can lead to a capture. Written when the capture runs without `--classify` on a diff that needs no review.                             | Records the verdict and summary; starts no reviewer. |
| `no-render-change` | The built `packages/styles/dist` (source maps excluded), `fonts` and `img` are identical at base and head, and no fixture file was added or modified. | Records the verdict and summary; starts no reviewer. |
| `no-difference`    | No capture error, and no pair differs or is new, including when no fixture file was chosen.                                                           | Records the verdict and summary; starts no reviewer. |
| `review`           | A pair differs or is new, or a build or a capture failed.                                                                                             | Passes the manifest to the visual reviewer.          |

The lead starts the visual reviewer on `review`. For visual-only styles work it
always starts the reviewer, whatever the verdict (see below). For any other
work and verdict it may still start one by its own choice. Otherwise it
records the verdict and the capture summary as the round's visual evidence
(the table's "starts no reviewer" applies to other work). The script always
removes its worktrees before it exits, whatever the verdict; the images,
manifest and report stay. The lead may narrow or override the automatic
selection with `--fixture` and `--viewport`, stating why in the round summary.

[Visual-only styles work](git-workflow.md#visual-only-styles-work) always gets
a visual review at every tier, because the visual review is its evidence. For
visual-only work the lead always starts the visual reviewer, whatever the
capture's verdict, and on a `not-required` gate it still runs the capture so
the reviewer has a manifest. A verdict other than `review` there means the
expected change did not render, and the reviewer reports it as `missing`. High work
gets a visual review whenever its diff changes rendering, because such a diff
always touches styles source or fixtures. The verifier's
[screenshots for visual claims](verification-harness.md#screenshots-for-visual-claims)
still apply to High work.

## Inputs

The visual reviewer starts with a clean context and reads only:

- the request: `base` and `head` (40-character SHAs of local commits), `round`,
  `capture` (the path of the capture manifest), `task` (the delivery issue URL
  or number, or the task text the person gave), `previous` (its own earlier
  findings with the lead session's answer to each, or `none`), and
  `previous capture`, the path of the previous round's capture manifest or
  `none`
- the list of changed paths from the base SHA to the head SHA, which it uses
  to check the fixture choice and the manifest's `gate`, not to judge
  the code
- the capture manifest and its images, which the lead captured: it judges only
  the `different` and `new` pairs, and opens no `same` pair's images (`same`
  pairs are available as counts only)
- after the blind pass only: the task's stated intent (the delivery issue or
  task text), the commit messages between the two SHAs and the changeset, at
  the head SHA
- the standards it judges by, in [priority order](#priorities): Section 508,
  the repository's accessibility and responsive-state rules,
  and [`BRAND_RULES.md`](../../packages/styles/BRAND_RULES.md) for the
  default theme

It never reads the lead session's transcript, worktree or messages,
or another reviewer's findings. It does not read the diff's
content beyond what it needs to pick fixture files and confirm a finding's cause.

## What it captures

Capturing is mechanical and judging is not, so they are split. The lead
session runs
[`scripts/visual-capture.mjs`](../../scripts/visual-capture.mjs) itself, for
the local base and head SHAs, in the background, and passes the manifest to the
reviewer on `review`, and always for visual-only styles work. The
reviewer never runs the script, builds or captures. The script does everything in the
list below except naming themes, and writes a manifest (schema 3) of image
paths and numbers: the `gate` (the classification), the `precheck` result,
`outputs` (`everyFixture`, and the changed `modules` with their selectors),
`diffConditions`, `revisions` (`source`, `base` and `head` as given or defaulted),
`selection.automatic` (each `{ fixture, new, reasons }`),
`selection.captured` (the fixture files captured: the automatic selection
unless the invoker overrode it),
`selection.viewports`, `selection.requested` (`fixtures` and `viewports`, null
when not requested), `removedFixtures`, `pairs` (keyed by `fixture`,
`viewport` and `condition`, with `status` `same`, `different`, `new` or
`error`), `errors` and the `verdict`. Images are under
`captures/<folder>/<file>/<viewport>-<condition>-<side>.png`.
Beside the manifest the script writes `report.html`: a self-contained static page with the verdict, base, head and
difference images side by side grouped by fixture file (differing and new
pairs first, same pairs summarised), both selection lists with reasons, the
removed fixture files and the capture errors. It opens from the output
directory with no server, and the script prints `Report: <path>` before
`Output: <dir>`.
`removedFixtures` lists the fixture files the head no longer has, for
information: they are never captured and never force `review`. The script
removes its worktrees before it exits on every path and prints
`Worktrees removed.`. The visual reviewer starts with that manifest, checks its
SHAs and its fixture choice, and judges only from the manifest and its images.
A fixture file it believes should have been captured is a `missing-capture`
finding, not something it captures itself.

Given neither `--base` nor `--head`, the script picks revisions. A dirty
working tree is compared with `HEAD` through a snapshot commit of the working
tree, made with a temporary index so the real index, branch and stash list stay
untouched. A clean tree compares `HEAD~1` with `HEAD`. Giving exactly one
revision is a usage error, and explicit revisions override the default. The
lead always passes them. A full run needs no `--out`: it makes a temporary
directory and prints `Output: <dir>` as its last line. The script refuses an
`--out` inside the repository.

`--fixture <folder>` or `--fixture <folder>/<file>.html` (repeatable) on a full
run replaces the captured fixture files and skips the `not-required` and
`no-render-change` stops, still recording `gate` and `precheck`. `--viewport
mobile|tablet|desktop` (repeatable) narrows the viewports and does not skip
those stops. When the captured files differ from the automatic selection, or
the viewports are narrowed, the script prints one `Selection:` line saying so.

The script captures fixture files (`<folder>/<file>.html`, such as
`button/default.html`) rendered in the fixture harness page with the full
compiled bundle, `dist/styles.css`. The harness routes requests inside the
browser context, so the capture serves nothing on a port. The script first
classifies the diff and stops with `not-required` when the gate admits no
path. Otherwise it builds only `@pathableai/styles` at both SHAs in detached
worktrees under its output directory, with build output in log files. The
output pre-check then hashes `packages/styles/dist` (source maps excluded),
`fonts` and `img` at both SHAs, and stops with `no-render-change` when the
outputs are identical and no fixture file was added or modified.

1. **Choose fixture files.** A fixture file is chosen when its HTML changed,
   when it is new, or when a compiled per-module stylesheet
   (`dist/css/<module>.css`, modules matched by name in `dist/css/manifest.json`)
   differs and one of that module's changed rules can apply to it. The script
   diffs the module's compiled rules (the utilities module like the component
   modules) and chooses the fixture files that carry every class a changed
   selector requires, any class, not only `pathable-*`; classes inside
   `:not()`, `:is()`, `:where()` and `:has()` are ignored. When a changed rule
   has no selector (an at-rule such as `@font-face` or a keyframes rule) or
   names no class, or the module exists at one revision only, the
   script chooses every fixture file whose required modules (the harness's
   `modulesFor`, from the manifest) include that module. A change to compiled
   output that names no component class (the base module, the
   default theme, the bundle without a module change, fonts, images) chooses
   every fixture file. A page-only or docs-generator-only change chooses
   nothing. The script records each chosen file's reasons: `New fixture file.`,
   `Its HTML changed.`, `Module "<name>" changed.`, or the every-fixture
   reason. The reviewer names each chosen fixture file, why, and its
   [theme](#the-default-theme-and-the-brand-book) in its reply.
2. **Captures.** Stage one captures every chosen file at the `default`
   condition with the pre-installed Playwright Chromium at the base and head
   SHAs, at mobile 375, tablet 768 and desktop 1280 px, full page, with
   animations disabled, after fonts load. Compare each pair by YIQ colour
   distance, with a pixel counting as different past 1 % of the largest
   distance, and produce a difference image.
3. **Conditions.** Stage one also captures `forced-colors` (emulated
   `forced-colors: active`) when the changed rules touch a colour property, a
   custom property or a forced-colors media query, and `reduced-motion`
   (emulated `prefers-reduced-motion: reduce`) when they touch a transition,
   an animation, keyframes or a prefers-reduced-motion query. Stage one also
   captures `focus` (keyboard focus on the first control, reached with Tab)
   when a changed rule's selector contains `:focus` (including
   `:focus-visible` and `:focus-within`), so a focus-only change is captured
   even when `default` is the same. Stage two captures `focus` and `text-200`
   (200 % root font size) at both SHAs, because Section 508 needs both, only
   for the fixture file and viewport whose `default` pair differs or is new,
   and skips any condition stage one already captured. 200 % text stays driven
   by a differing or new `default` pair.
4. **Measurements.** For every text and focus indicator in a `different` or
   `new` pair at `default` and `focus`, the script reads the foreground and
   background colours from the head page's computed styles and computes the
   contrast ratio. It marks text over an image or gradient `needsSample`, and
   the reviewer samples its pixels from the capture.

Captures are evidence for the review. They are never committed.

## Priorities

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
   [below](#the-default-theme-and-the-brand-book).
4. **The task's stated intent**, and the instructions in the request,
   this document and the skill.

### When Section 508 conflicts with an instruction

Instructions can contradict Section 508: a brand rule, the task's
stated intent, the lead session's justification of an earlier finding, a
story written to show a failing combination, or this document and the skill
themselves. When following any instruction would mean passing a Section 508
failure, the reviewer does not resolve it, even where
[`BRAND_RULES.md`](../../packages/styles/BRAND_RULES.md) already says
accessibility takes priority. It reports:

- the `section-508` finding, blocking, with its criterion
- a `section 508 conflict` escalation naming that finding, the instruction,
  where it came from, and what each side requires

It never closes a `section-508` finding as `justified`; only `fixed`, or a
person's decision relayed by the lead session, closes it. The lead stops and
hands the decision to a person.

### The default theme and the brand book

Only the default theme must follow the brand book. The default theme is
`@pathableai/styles` as it ships, with the values in
`packages/styles/src/theme-default.scss`, and React components with no
`theme` or a `ThemeProvider` that overrides nothing. A story that applies any
other theme, such as a `ThemeProvider` with overrides, a consumer theme
example, or a dark or high-contrast candidate, is captured with theme
`other`.

- Default-theme stories are judged against every priority above, including
  [`BRAND_RULES.md`](../../packages/styles/BRAND_RULES.md): its palette, colour
  hierarchy and pairings, typography, iconography and the violations it lists.
- Other-theme stories are judged against Section 508, the owning docs and the
  task's intent, and never against the brand book. A `brand` finding on one is
  invalid.

## How it judges

The review has two passes, in this order, so the author's account cannot
anchor what the reviewer sees.

1. **Blind pass.** Before reading anything the task says about
   itself, look at the `different` and `new` pairs alone (on a repeat round,
   those whose head image changed, new ones, and ones tied to open findings).
   Write down each visible difference between base and head, and each visible
   defect at the head: clipped or overlapping content, horizontal overflow,
   misaligned icons or baselines, inconsistent spacing within a component,
   text that is unreadable against its background, a missing or doubled focus
   indicator, a state that looks like a different state, or a layout that
   breaks at one viewport. `same` pairs are counts only, and the reviewer does
   not open their images. Then check the head images of those pairs against the
   [priorities](#priorities), Section 508 first.
2. **Intent pass.** Now read the task, the commit messages and the changeset.
   Match each difference from the blind pass to the stated change. A
   difference the task does not describe is unexplained, however small. A
   stated change with no visible difference where one was expected is also a
   finding.

A Light delivery issue states that nothing visible changes. Any visible
difference on one is a blocking `tier` finding: the work is Standard, and
the lead session raises the tier before anything else.

A defect or Section 508 failure that the base already had, in a story the
change does not touch, is not this review's finding. The reviewer
files it as a bug issue under
[Defects found along the way](orchestration.md#defects-found-along-the-way)
and names the issue in its reply.

## Findings

Each visual review reply names the reviewed head SHA, the base SHA, the round,
the stories captured, the page that shows the captures, every finding still
open, the findings this round closes, and any escalations. Each finding has:

- `id`: `VR-001`, `VR-002`, and so on, kept across rounds until closed
- `severity`: `blocking` when merging would ship a Section 508 failure, an
  unintended or unexplained visible change, a visible defect, or a Light
  change that alters rendering; otherwise `advisory`. A `section-508`
  finding is always blocking.
- `category`, one of:

  | Category          | What it covers                                                                                      |
  | ----------------- | --------------------------------------------------------------------------------------------------- |
  | `section-508`     | A Section 508 failure at the head in a story the change touches, with its WCAG criterion            |
  | `regression`      | A visible change the task did not intend: a component it did not mean to touch, or a state it broke |
  | `unexplained`     | A visible change the task, commit messages and changeset do not describe                            |
  | `defect`          | A visible defect at the head, whether or not the base had it, in a story the change touches         |
  | `brand`           | A default-theme rendering that breaks [`BRAND_RULES.md`](../../packages/styles/BRAND_RULES.md)      |
  | `missing`         | A stated visible change with no visible difference, or an affected state no story shows             |
  | `tier`            | A visible change on work labelled Light                                                             |
  | `missing-capture` | A fixture file, or a pair that errored, that should have been captured                              |

  A `missing-capture` finding is advisory. It names the fixture file the
  reviewer believes should have been captured, and why. The lead answers it
  by re-running the capture for the next round with `--fixture` naming the
  automatic selection plus that file, or with a justification. The reviewer
  never captures it itself.

- `fixture`: the fixture file, and `viewport` (`mobile`, `tablet` or
  `desktop`) and `condition` (`default`, `focus`, `forced-colors`,
  `text-200`, `reduced-motion`) where they apply
- `criterion`: for a `section-508` finding, the WCAG success criterion it
  fails, such as `1.4.3`
- `summary`: the problem in one sentence
- `observed`: what the head capture shows, and, for a difference, what the
  base showed
- `confidence`: `high` or `medium`; the reviewer drops anything less
- `verification`: how the reviewer confirmed it, for example the pixel count
  of the difference, a contrast sample, or a comparison against the base image

A review reports at most ten findings, most severe first. It is clean when no
blocking finding and no escalation is open. There is no gate: the lead
session reads the reply and answers every finding.

## Screenshots page

The reviewer publishes the script's `report.html` as its private page per
round (an Artifact in Claude Code sessions), rather than building its own, and
names that page's URL in its reply. The report references every image by a
path relative to the output directory, so the reviewer publishes the HTML
together with every image it references as supporting files at the same
relative paths (the Artifact tool's `files` map: the published path is the
path the report uses, the source is that file under the manifest's
directory). When the images exceed one publish's file limit, it publishes the
rest in further publishes to the same URL, which add to the files already
there. It then opens the page once to confirm the images load. A private page is allowed; the reviewer does not post the images on the
pull request or anywhere else. The lead may link the page in the pull request
body so a person can look at the same images. The page is evidence; the reply
is the review.

## The visual review loop

The lead session sends the visual reviewer a request in the same review
round as the code review request, on the same local head. It runs the gate
and the capture script itself first, and sends the request on `review`, and
always for visual-only styles work, passing the manifest. A reviewer
finding about a missing capture is answered by the lead re-capturing, not by
the reviewer. A repeat request after a fix
names the new head, the reviewer's own previous findings with, for each open
finding, the fixing commit or a written justification, and
`previous capture: <path to the previous round's capture manifest, or none>`. Repeat
rounds carry pairs forward by fixture file, viewport and condition.
With `none`, a missing value or an unreadable manifest the reviewer reviews
every pair as in round one and says so.

The reviewer replies with its findings, the page URL, the closures of its
previous findings and any escalation. It records and posts nothing else.

On a repeat round it reads the new capture, and closes each finding as
`fixed`, `justified` or `withdrawn`, as the code reviewer does. A `justified`
blocking finding goes in the pull request's **Decisions for the reviewer**.

Before the blind pass, the reviewer compares each pair's head image in the
new manifest with the head image of the same fixture file, viewport and condition in
the previous manifest, pixel by pixel. The blind pass and the Section 508
checks (contrast rows, 200 % text, focus indicator) then cover every pair
whose head image changed since the previous round, every pair new to this
manifest, and every fixture file tied to an open finding. A pair whose head image is
unchanged since the previous round and that is tied to no open finding is
carried from the previous review and not judged again. If the previous
manifest is missing, unreadable or has a different `baseSha`, or the previous
visual review reported ten findings (the cap), the reviewer reviews every pair
as in round one and says so. The intent pass still reads the task in full
every round and checks every base-to-head difference in the manifest,
including pairs carried from the previous review, against it.

A review covers the reviewed head. It still covers a later head when every
commit since changes no path, or when the head only merged the base branch in
and the diff against its base is unchanged, as
[Keeping up to date](git-workflow.md#keeping-up-to-date) defines. Any other change
needs a new request.

### Escalation

Escalate to a person, through the lead session, instead of
continuing when:

- Section 508 conflicts with any instruction, as
  [above](#when-section-508-conflicts-with-an-instruction), with a
  `section 508 conflict` escalation
- the reviewer and the lead session disagree whether a visible
  change is intended or acceptable
- a blocking finding is still open in round three
- a finding needs a design decision, such as a brand rule that does not cover
  the case

An escalated delivery issue waits for a person, who decides or tells the
sessions how to continue.

## Boundaries

The visual reviewer is read-only. It edits no branch, pull request, or issue,
and does not fix rendering or propose patches. It posts
nothing on GitHub. Its only writes are the private screenshots page, its reply
and bug issues for unrelated defects.

## Known limits

- Captures are Chromium only. `forced-colors` and reduced motion are
  emulated.
- The capture's pixel counts include anti-aliased edge pixels. Base and head
  render in the same browser, so edges differ only where content moved.
- The reviewer judges fixture files. A rendering change that no fixture file
  shows is invisible to it, which is why `missing` is a category: it reports
  an affected state without a fixture file rather than passing it.
- When the head merges the base branch in, captures taken before that merge
  do not show how the base's own changes combine with the pull request's.
