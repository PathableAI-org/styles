# The loop, escalation, boundaries and known limits

Part of the `visual-reviewer` skill; start from [the skill](SKILL.md).

## The visual review loop

The lead session sends the visual reviewer a request in the same review
round as the code review request, on the same local head. It runs the gate
and the capture script itself first, and sends the request on `review`, or by
its own choice for any other verdict, passing the manifest. A reviewer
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
manifest is missing, unreadable or has a different `baseSha`, or the
previous visual review reported ten findings (the cap), the reviewer reviews every pair
as in round one and says so. The intent pass still reads the task in full
every round and checks every base-to-head difference in the manifest,
including pairs carried from the previous review, against it.

A review covers the reviewed head. It still covers a later head when every
commit since changes no path, or when the head only merged the base branch in
and the pull request's own diff is unchanged: the patch ID of
`git diff --binary <merge-base>..<sha>`, with the merge base taken against
the base branch each time, is the same at the reviewed head and the later
one. Any other change needs a new request.

## Escalation

Escalate to a person, through the lead session, instead of
continuing when:

- Section 508 conflicts with any instruction, as the priorities reference
  describes under "When Section 508 conflicts with an instruction", with a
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
