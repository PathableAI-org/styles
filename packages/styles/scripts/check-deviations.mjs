// Checks the USWDS deviation registers (deviations/<component>.md) against the
// SCSS in both directions: every entry has an override that cites its id, and
// every id the SCSS cites has an entry. Run by the styles build and as
// `check:deviations`. deviations/README.md states the layout and numbering.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { FAMILIES } from '@pathableai/component-pages'

export const FIELDS = [
  'Component',
  'Claim family',
  'Override',
  'USWDS does',
  'PathAble changes',
  'Reason',
  'USWDS version',
  'Upstream',
]

const LEGACY_ID = /^DEV-(\d{3})$/u
const COMPONENT_ID = /^DEV-([a-z0-9]+(?:-[a-z0-9]+)*)-[1-9]\d*$/u
// The last three-digit id, and the three-digit numbers no entry ever took. New
// entries are numbered within their component, so no new entry takes either.
const LAST_LEGACY_ID = 162
const UNUSED_LEGACY_IDS = new Set([14, 39, 110, 116])
const CITATION = /USWDS deviation (DEV-[a-z0-9]+(?:-[a-z0-9]+)*)/gu
const SRC_PREFIX = 'packages/styles/src/'

/** The entries of the register: id, title and the fields by name. */
export function parseRegister(text) {
  const entries = []
  let entry = null
  let field = null
  for (const line of text.split('\n')) {
    const heading = /^## (.*)$/u.exec(line)
    if (heading) {
      const [, id = '', title = ''] = /^([^:]*):?\s*(.*)$/u.exec(heading[1])
      entry = { id: id.trim(), title, fields: {} }
      entries.push(entry)
      field = null
      continue
    }
    if (!entry) continue
    const bullet = /^- \*\*(.+?):\*\*\s*(.*)$/u.exec(line)
    if (bullet) {
      field = bullet[1]
      entry.fields[field] = bullet[2].trim()
    } else if (field && /^\s+\S/u.test(line)) {
      entry.fields[field] = `${entry.fields[field]} ${line.trim()}`.trim()
    } else {
      field = null
    }
  }
  return entries
}

/** The ids cited in one file's text. */
export function citedIds(text) {
  return [...text.matchAll(CITATION)].map((match) => match[1])
}

/** What is wrong with an id in the register of the component `slug`. */
function idProblem(id, slug) {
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

/**
 * Every problem between the registers and the SCSS.
 * `registers` maps repository-relative register paths to contents.
 * `scss` maps repository-relative paths under packages/styles/src to contents.
 */
export function findProblems({ registers, scss, familyIds, installedVersion }) {
  const problems = []
  const entries = Object.entries(registers).flatMap(([register, text]) =>
    parseRegister(text).map((entry) => ({ ...entry, register })),
  )
  const known = new Set(entries.map((entry) => entry.id))
  const seen = new Set()
  const citedBy = new Map()
  for (const [path, text] of Object.entries(scss)) {
    for (const id of citedIds(text)) {
      citedBy.set(id, [...(citedBy.get(id) ?? []), path])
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
      if (!(name in entry.fields))
        problems.push(`${at}: lacks the ${name} field`)
      else if (!entry.fields[name])
        problems.push(`${at}: the ${name} field is empty`)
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
      if (!(path in scss))
        problems.push(`${at}: the override file ${override} does not exist`)
      else if (!citedIds(scss[path]).includes(entry.id))
        problems.push(`${at}: ${override} does not cite ${entry.id}`)
    }
    if (!citedBy.has(entry.id)) problems.push(`${at}: no SCSS file cites it`)
    const version = entry.fields['USWDS version']
    if (version && version !== installedVersion)
      problems.push(
        `${at}: USWDS version ${version} differs from the installed ${installedVersion}`,
      )
  }
  return problems
}

function scssFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) =>
    item.isDirectory()
      ? scssFiles(join(dir, item.name))
      : item.name.endsWith('.scss')
        ? [join(dir, item.name)]
        : [],
  )
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const repo = join(root, '..', '..')
  const registerDir = join(root, 'deviations')
  const registerFiles = existsSync(registerDir)
    ? readdirSync(registerDir)
        .filter((name) => name.endsWith('.md') && name !== 'README.md')
        .sort()
    : []
  if (registerFiles.length === 0) {
    process.stderr.write('packages/styles/deviations/ has no register file\n')
    process.exit(1)
  }
  const scss = Object.fromEntries(
    scssFiles(join(root, 'src')).map((file) => [
      relative(repo, file).split('\\').join('/'),
      readFileSync(file, 'utf8'),
    ]),
  )
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const registers = Object.fromEntries(
    registerFiles.map((name) => [
      `packages/styles/deviations/${name}`,
      readFileSync(join(registerDir, name), 'utf8'),
    ]),
  )
  const problems = findProblems({
    registers,
    scss,
    familyIds: FAMILIES.map((family) => family.id),
    installedVersion: pkg.dependencies['@uswds/uswds'],
  })
  if (problems.length > 0) {
    for (const problem of problems) process.stderr.write(`${problem}\n`)
    process.exit(1)
  }
  const count = Object.values(registers).flatMap(parseRegister).length
  process.stdout.write(
    `check-deviations: ${count} deviation(s) registered and cited\n`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
