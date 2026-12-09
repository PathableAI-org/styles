# When a visual review runs

Rules for the lead session, and for the reviewer to know why a request does or
does not arrive. Part of the `visual-reviewer` skill; start from
[the skill](SKILL.md).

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

[`scripts/visual-capture/classify.mjs`](../../../scripts/visual-capture/classify.mjs)
owns the exact rule and its list of paths. The lead session never judges by
hand. In the review round it runs:

```sh
node scripts/visual-capture.mjs --base <base SHA> --head <head SHA> --classify
```

This builds nothing and takes about a second. Exit 0 means a visual review is
required; exit 3 means it is not. The lead quotes the verdict line in the round
summary. On `not-required` the lead records the verdict and stops: for any
work, it runs no capture and starts no reviewer.

Otherwise the lead runs the capture in the background with explicit `--base`
and `--head`, and owns it: the visual reviewer never runs the script. The
capture can end early, and writes a manifest `verdict`:

| Verdict            | Meaning                                                                                                                                               | What the lead does                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `not-required`     | No changed path can lead to a capture. Written when the capture runs without `--classify` on a diff that needs no review.                             | Records the verdict and summary; starts no reviewer. |
| `no-render-change` | The built `packages/styles/dist` (source maps excluded), `fonts` and `img` are identical at base and head, and no fixture file was added or modified. | Records the verdict and summary; starts no reviewer. |
| `no-difference`    | No capture error, and no pair differs or is new, including when no fixture file was chosen.                                                           | Records the verdict and summary; starts no reviewer. |
| `review`           | A pair differs or is new, or a build or a capture failed.                                                                                             | Passes the manifest to the visual reviewer.          |

The lead starts the visual reviewer on `review`, or by its own choice for any
other verdict. For
[visual-only styles work](../../git-workflow.md#visual-only-styles-work) it always
makes that choice, whatever the capture's verdict (see below). Otherwise it
records the verdict and the capture summary as the round's visual evidence. The script always
removes its worktrees before it exits, whatever the verdict; the images,
manifest and report stay. The lead may narrow or override the automatic
selection with `--fixture` and `--viewport`, stating why in the round summary.

[Visual-only styles work](../../git-workflow.md#visual-only-styles-work) always gets
a visual review at every tier, because the visual review is its evidence. For
visual-only work the lead always starts the visual reviewer, whatever the
capture's verdict. A verdict other than `review` there means the
expected change did not render, and the reviewer reports it as `missing`. High work
gets a visual review whenever its diff changes rendering, because such a diff
always touches styles source or fixtures. The verifier's screenshots for visual
claims, in the [verifier's rules](../../roles/verifier.md), still
apply to High work.
