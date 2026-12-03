# Changesets

A changeset records one consumer-visible change to `@pathableai/styles` or
`@pathableai/react` and becomes that change's entry in the package's
`CHANGELOG.md`. The two packages are versioned independently.

In short:

- A pull request that changes anything a package ships (its code, its
  consumer agent guidance or its other shipped documentation) carries a
  changeset. Tests, stories, the Storybook site, `docs/` and tooling do not.
- Both packages are below 1.0.0, so a breaking change is a `minor` marked
  `**Breaking change**`, with migration steps; additions are `minor`; fixes,
  visual changes and documentation are `patch`.
- The summary is written for someone upgrading the package, not for a
  reviewer.

`@pathableai/react` is currently in `ignore` in `config.json`. Write its
changesets as usual and commit them; `pnpm changeset` does not offer an
ignored package, so write the file by hand. The `ignore` list holds them
until the catalog release
[#953](https://github.com/PathableAI-org/styles/issues/953), which lifts it
and consolidates them. While any React changeset is pending, the release
workflow publishes nothing, so `@pathableai/styles` releases wait for #953
too. Whether that should change is decided in
[#956](https://github.com/PathableAI-org/styles/issues/956), not here.

A changeset names `@pathableai/react` alone, never in the same file as
`@pathableai/styles`: such a file makes `changeset version` fail with "Found
mixed changeset". A run holding both packages' changesets in separate files
succeeds.

The full rules (the public contract, the bump table and how to write the
summary) are in the [`changeset` skill](../.agents/skills/changeset/SKILL.md),
which agents follow and people can read too.

## Commands

Create a changeset:

```bash
pnpm changeset
```

Inspect pending releases without changing package manifests:

```bash
pnpm changeset:status
```

Apply pending changesets to package versions and changelogs:

```bash
pnpm version-packages
```

Do not run `pnpm release` from a feature branch. Publishing is reserved for the
repository release workflow after package builds and release changes have been
reviewed.
