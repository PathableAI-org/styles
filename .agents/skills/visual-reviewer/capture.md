# What the capture does

Part of the `visual-reviewer` skill; start from [the skill](SKILL.md).

Capturing is mechanical and judging is not, so they are split. The lead
session runs
[`scripts/visual-capture.mjs`](../../../scripts/visual-capture.mjs) itself, for
the local base and head SHAs, in the background, and passes the manifest to the
reviewer on `review`, or by its own choice for any other verdict. The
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
   theme (see the default theme rule in the priorities reference) in its
   reply.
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
