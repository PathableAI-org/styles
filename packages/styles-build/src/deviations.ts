/**
 * The USWDS deviation rules: every register entry has an override that cites
 * its id, and every id the SCSS cites has an entry. The layout and numbering
 * are in packages/styles/deviations/README.md.
 */

import { basename } from 'node:path'

import { Markdown, type MarkdownTree } from '@pathableai/tooling/markdown'
import { Effect, Schema } from 'effect'

/** The fields every entry has, in the order their problems are reported. */
const FIELDS = [
  'Component',
  'Claim family',
  'Override',
  'USWDS does',
  'PathAble changes',
  'Reason',
  'USWDS version',
  'Upstream',
] as const

const field = Schema.optionalKey(Schema.String)

const Entry = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  fields: Schema.Struct({
    Component: field,
    'Claim family': field,
    Override: field,
    'USWDS does': field,
    'PathAble changes': field,
    Reason: field,
    'USWDS version': field,
    Upstream: field,
  }),
})

/** One register entry. A field the register does not write is absent. */
export type Entry = typeof Entry.Type

const decodeEntries = Schema.decodeUnknownEffect(Schema.Array(Entry))

const LEGACY_ID = /^DEV-(\d{3})$/u
const COMPONENT_ID = /^DEV-([a-z0-9]+(?:-[a-z0-9]+)*)-[1-9]\d*$/u
// The last three-digit id, and the three-digit numbers no entry ever took. New
// entries are numbered within their component, so no new entry takes either.
const LAST_LEGACY_ID = 162
const UNUSED_LEGACY_IDS = new Set([14, 39, 110, 116])
const CITATION = /USWDS deviation (DEV-[a-z0-9]+(?:-[a-z0-9]+)*)/gu
const SRC_PREFIX = 'packages/styles/src/'

/**
 * The entries as written. A `## ` line starts an entry and a `- **Name:**`
 * line starts a field in any block, a code block or comment included: skipping
 * one there would hide an entry from the check.
 */
const writtenEntries = (text: string, tree: MarkdownTree) => {
  const lines = text.split('\n')
  // By offset: the parser also ends a line at a lone "\r", which `split` does not.
  const indexOf = (offset = 0) => text.slice(0, offset).split('\n').length - 1
  const entries: Array<{
    id: string
    title: string
    fields: Record<string, string>
  }> = []
  let index = 0
  for (const { position } of tree.children) {
    const end = indexOf(position?.end.offset)
    for (
      index = Math.max(index, indexOf(position?.start.offset));
      index <= end;
      index++
    ) {
      const line = lines[index] ?? ''
      const heading = /^## (.*)$/u.exec(line)
      if (heading) {
        const [, id = '', title = ''] =
          /^([^:]*):?\s*(.*)$/u.exec(heading[1] ?? '') ?? []
        entries.push({ id: id.trim(), title, fields: {} })
        continue
      }
      const entry = entries.at(-1)
      const bullet = /^- \*\*(.+?):\*\*\s*(.*)$/u.exec(line)
      if (!entry || !bullet) continue
      const [, name = '', first = ''] = bullet
      // The indented lines directly after the bullet continue its value.
      const rest = lines.slice(index + 1)
      const stop = rest.findIndex((next) => !/^\s+\S/u.test(next))
      entry.fields[name] = [
        first,
        ...rest.slice(0, stop < 0 ? undefined : stop),
      ]
        .map((part) => part.trim())
        .join(' ')
        .trim()
    }
  }
  return entries
}

/** The entries of the register `text`: id, title and the fields by name. */
export const parseRegister = Effect.fn('parseRegister')(function* (
  text: string,
) {
  const markdown = yield* Markdown
  const tree = yield* markdown.parseTree(text, { frontMatter: false })
  // The entries are built here from strings, so a decoding failure is a bug.
  return yield* Effect.orDie(decodeEntries(writtenEntries(text, tree)))
})

/** The ids cited in one file's text. */
function citedIds(text: string): Array<string> {
  return Array.from(text.matchAll(CITATION), (match) => match[1] ?? '')
}

/** What is wrong with an id in the register of the component `slug`. */
function idProblem(id: string, slug: string): string | null {
  const legacy = LEGACY_ID.exec(id)
  if (legacy) {
    const number = Number(legacy[1])
    return number > LAST_LEGACY_ID || UNUSED_LEGACY_IDS.has(number)
      ? `a new entry takes no three-digit id; use DEV-${slug}-<n>`
      : null
  }
  const own = COMPONENT_ID.exec(id)
  if (!own) return 'the id is not DEV- and three digits or DEV-<component>-<n>'
  return own[1] === slug ? null : `the id names ${own[1]}, not ${slug}`
}

/** What the rules compare. */
export interface DeviationSources {
  /** Repository-relative register paths to their entries. */
  readonly registers: Readonly<Record<string, ReadonlyArray<Entry>>>
  /** Repository-relative paths under packages/styles/src to contents. */
  readonly scss: Readonly<Record<string, string>>
  readonly familyIds: ReadonlyArray<string>
  readonly installedVersion: string
}

/** Every problem between the registers and the SCSS. */
export function findProblems({
  registers,
  scss,
  familyIds,
  installedVersion,
}: DeviationSources): Array<string> {
  const problems: Array<string> = []
  const entries = Object.entries(registers).flatMap(([register, parsed]) =>
    parsed.map((entry) => ({ ...entry, register })),
  )
  const known = new Set(entries.map((entry) => entry.id))
  const seen = new Set<string>()
  const cited = new Set<string>()
  for (const [path, text] of Object.entries(scss)) {
    for (const id of citedIds(text)) {
      cited.add(id)
      if (!known.has(id))
        problems.push(`${path} cites ${id}, which the register lacks`)
    }
  }
  for (const entry of entries) {
    const at = `${entry.register}: ${entry.id || '(no id)'}`
    const slug = basename(entry.register, '.md')
    const wrongId = idProblem(entry.id, slug)
    if (wrongId) problems.push(`${at}: ${wrongId}`)
    if (seen.has(entry.id)) problems.push(`${at}: the id repeats`)
    seen.add(entry.id)
    for (const name of FIELDS) {
      const value = entry.fields[name]
      if (value === undefined) problems.push(`${at}: lacks the ${name} field`)
      else if (!value) problems.push(`${at}: the ${name} field is empty`)
    }
    const component = entry.fields.Component
    const home = component?.toLowerCase().replaceAll(' ', '-')
    if (home && home !== slug)
      problems.push(`${at}: the Component ${component} belongs in ${home}.md`)
    const family = entry.fields['Claim family']
    if (family && !familyIds.includes(family))
      problems.push(`${at}: "${family}" is not a claim family id`)
    const override = entry.fields.Override
    if (override) {
      const path = override.startsWith(SRC_PREFIX)
        ? override
        : `${SRC_PREFIX}${override}`
      const overridden = scss[path]
      if (overridden === undefined)
        problems.push(`${at}: the override file ${override} does not exist`)
      else if (!citedIds(overridden).includes(entry.id))
        problems.push(`${at}: ${override} does not cite ${entry.id}`)
    }
    if (!cited.has(entry.id)) problems.push(`${at}: no SCSS file cites it`)
    const version = entry.fields['USWDS version']
    if (version && version !== installedVersion)
      problems.push(
        `${at}: USWDS version ${version} differs from the installed ${installedVersion}`,
      )
  }
  return problems
}
