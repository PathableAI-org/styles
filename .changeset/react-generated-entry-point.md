---
'@pathableai/react': minor
---

**Breaking change**: Replaces the hand-written
`agent-guidance/pathable-react/SKILL.md` with an entry point generated at build
time from the shared sources, at the same path, and removes two guidance pages.

- The new entry point states the root stylesheet import, not to add
  `@pathableai/styles` yourself, the supported React versions from the peer
  dependency range, the Server Component boundary and the accessibility
  boundary. It shows how to resolve the `@pathableai/styles` guidance from
  `@pathableai/react`, and links each component page and the className page.
- `references/server-and-client.md` and `references/styling-and-theming.md`
  are removed, and the theming guidance is dropped.

**Migration**:

- Agents keep reading the same `SKILL.md` path; nothing to change there.
- Links to `references/server-and-client.md` and
  `references/styling-and-theming.md` no longer resolve. The Server Component
  guidance is now in `SKILL.md`.
- Theming guidance is no longer shipped.
