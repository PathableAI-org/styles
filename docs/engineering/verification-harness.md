# Verification harness

This document explains independent verification for High-risk pull requests to
people. The rules agents follow, the claim format and the evidence channels are
owned by
[`.agents/verification-harness.md`](../../.agents/verification-harness.md), the
verifier's addendum [`.agents/roles/verifier.md`](../../.agents/roles/verifier.md)
and the plugin's `role-common` and `role-verifier` skills; where this page
differs, they win. [Git workflow](git-workflow.md) explains tiers and merge
rules, [Component testing](../testing/README.md) owns durable tests, and
[Orchestration](orchestration.md) explains the lead and subagents.

The running system is the styles Storybook and the packed packages.
Verification uses synthetic content only and reports what was observed at one
one local head SHA. The verifier replies to the lead and
posts nothing on GitHub. The repository keeps its own verifier agent only
because the role needs the `Write` and `Artifact` tools for its screenshots
page.

## Why claims

High work can break a consumer, so its evidence is stated before the work
starts. The delivery issue numbers claims `V-001`, `V-002` and so on, and the
pull request's Evidence table repeats them. Each claim names the meaningful
violation, the observation that tells the claim from that violation, and the
channel that can make the observation. The `plan-verification` skill is the
procedure for drafting them.

For High new behaviour the maintainer accepts the claims and approach before
work begins. A claim that changes during implementation goes back to the issue
and stops for the maintainer, so the pull request's evidence is never quietly
rewritten.

## Why channels

Each channel observes one kind of fact, and a delivery's verification seams are
each observed through exactly one. A successful build does not prove keyboard
behaviour, a DOM snapshot does not prove rendering, and a source diff does not
prove the packed consumer artifact, so the claim picks the channel that can
see its fact. Durable regression coverage stays in committed stories and
tests. Temporary browser probes, screenshots and transcripts are evidence for
the review and are not committed.

## Why the verifier works this way

- **Checker evidence first.** It cites the checker's latest report on the head
  for each claim a passed check already shows through the claim's channel, when
  that check would fail for a meaningful violation of the claim, so a check
  the checker has just run is not run twice.
- **Clean worktree for the rest.** For the claims it must observe itself, it
  builds in a detached worktree at the head SHA and never reuses the lead's
  build output, so the result is an observation of one SHA, not of the lead's
  working state. When every claim is cited, it builds nothing.
- **Claims from the request only.** A missing, ambiguous or changed claim is
  `not observed`, because a verifier that infers claims would verify its own
  guess.
- **Expectations first.** It writes down what it expects before it reads the
  code, so the code cannot shape the expectation.
- **Three results.** `established`, `failed` and `not observed`; the last two
  are not passing. Manual assistive-technology work stays unestablished until a
  person records the observation.
- **Replies only.** A retry is a new run that supersedes the earlier reply.
- **Screenshots for visual claims.** For a visual claim it publishes one
  private page and names it in that claim's evidence. Screenshots never decide
  a result on their own.

## When High work counts as verified

The lead treats High work as verified when the latest reply is for the current
head, names at least one claim and establishes every claim, reports every story
passing, and contains no violation outside the claims and no open escalation;
and when the latest code and scope reviews cover that head with no blocking
finding open and every scope finding answered. No gate enforces this. The
verifier may reply after the push, beside CI; its result gates the High merge
approval (the pull request's ready state), so the lead asks for approval only
once it is verified, but it does not hold back the push.

A later commit needs a new round unless it changes no path, so an update from
`main` is verified again even when the pull request's own patch is unchanged.
[Approval and review across merges of `main`](../../.agents/git-workflow.md#approval-and-review-across-merges-of-main)
says whether the earlier reviews still cover such a head. The lead stops for a
person when a claim still fails after three rounds, a blocking finding remains
in round three, the accepted scope or claim must change, or the verifier and
the lead disagree about the observation.

## Known limits

- The harness observes this repository's styles Storybook and packed packages.
  It does not prove behaviour inside a consuming application; link that
  consumer's own issue and treat its evidence as a separate release and
  adoption concern.
- Automated accessibility checks do not replace manual keyboard or
  assistive-technology review where the claim needs it.
