# Engineering overview

This folder explains to people why the delivery process works the way it does.
The rules agents follow live in `.agents/`, the repository skills and the
`pathable-engineering` plugin, and they win where these pages differ. Read this
page first; each step below links to the page that gives the reasons.

## From a consumer need to a release

1. **A consumer need becomes an issue.** A consumer that cannot do something
   with the released packages files an issue here. A maintainer plans it by
   interview, and `/pathable-engineering:to-epic` turns it into an epic that states the
   outcome and proposes a risk tier. Larger plans are split into draft epics
   first. See [Planning](planning.md) and
   [Git workflow](git-workflow.md#how-a-consumer-need-flows).
2. **The risk tier sets the weight.** High work can break a consumer or change
   the rules agents work under, so it gets numbered claims, an independent
   verifier and a person's approval. Standard and Light work get less. See
   [Risk tiers](git-workflow.md#risk-tiers).
3. **One lead session delivers it.** The lead settles the design, has an
   implementer build the change and a fresh checker check it, all on local
   commits. See [Orchestration](orchestration.md).
4. **Independent reviews run locally.** A code review and a scope review run on
   every change, a verifier on High work, a comment review when a `.ts`,
   `.tsx` or `.mjs` file changes, and a visual review when the change renders differently. Each replies only to the lead. See
   [Code review](code-review.md), [Verification harness](verification-harness.md)
   and [Visual review](visual-review.md).
5. **The lead opens one pull request** once every review is clean, with a
   changeset when a published package changes.
6. **Approval and the merge queue.** A person approves High work, unless the
   person approved its plan beforehand and plan approval's checks hold;
   routine work is approved by the coordinating session or the lead. The lead enqueues the
   pull request in GitHub's merge queue and follows it until it merges. See
   [Merge timing](git-workflow.md#merge-timing).
7. **A release.** The `ci: version packages` pull request publishes to npm
   after a person approves the deployment. The need is done when a published
   version contains it.

Drift review sits outside this path. It looks for slow decay that no single
pull request shows. See [Drift review](drift-review.md).

## Where each kind of rule lives

| Question                             | Owner                                                           |
| ------------------------------------ | --------------------------------------------------------------- |
| How does the lead run the loop?      | `orchestrate` skill, its profile and `.agents/orchestration.md` |
| Tiers, branches, merges, corrections | `.agents/git-workflow.md`                                       |
| What a role does                     | Plugin role skills and `.agents/roles/`                         |
| Claims and evidence channels         | `.agents/verification-harness.md`                               |
| How is Effect code written?          | `.agents/effect.md`                                             |
| Why any of it is the way it is       | The pages in this folder                                        |

Decisions the maintainer made, and when, are recorded in
[Orchestration](orchestration.md#decisions).
