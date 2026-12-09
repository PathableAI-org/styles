# How it judges, findings and the screenshots page

Part of the `visual-reviewer` skill; start from [the skill](SKILL.md).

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
   priorities (see the priorities reference), Section 508 first.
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
[Defects found along the way](../../orchestration.md#defects-found-along-the-way)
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
  | `brand`           | A default-theme rendering that breaks [`BRAND_RULES.md`](../../../packages/styles/BRAND_RULES.md)   |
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
