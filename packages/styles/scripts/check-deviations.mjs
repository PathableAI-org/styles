// Checks the USWDS deviation register (DEVIATIONS.md) against the SCSS in both
// directions: every entry has an override that cites its id, and every id the
// SCSS cites has an entry. Run by the styles build and as `check:deviations`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { FAMILIES } from '../../../fixtures/harness/claims-declaration.mjs'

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

const ID_FORMAT = /^DEV-\d{3}$/u
const CITATION = /USWDS deviation (DEV-\d+)/gu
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

/**
 * Every problem between the register and the SCSS.
 * `scss` maps repository-relative paths under packages/styles/src to contents.
 */
export function findProblems({ register, scss, familyIds, installedVersion }) {
  const problems = []
  const entries = parseRegister(register)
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
    const at = entry.id || '(no id)'
    if (!ID_FORMAT.test(entry.id))
      problems.push(`${at}: the id is not DEV- and three digits`)
    if (seen.has(entry.id)) problems.push(`${at}: the id repeats`)
    seen.add(entry.id)
    for (const name of FIELDS) {
      if (!(name in entry.fields))
        problems.push(`${at}: lacks the ${name} field`)
      else if (!entry.fields[name])
        problems.push(`${at}: the ${name} field is empty`)
    }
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
  const registerPath = join(root, 'DEVIATIONS.md')
  if (!existsSync(registerPath)) {
    process.stderr.write('packages/styles/DEVIATIONS.md does not exist\n')
    process.exit(1)
  }
  const scss = Object.fromEntries(
    scssFiles(join(root, 'src')).map((file) => [
      relative(repo, file).split('\\').join('/'),
      readFileSync(file, 'utf8'),
    ]),
  )
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const register = readFileSync(registerPath, 'utf8')
  const problems = findProblems({
    register,
    scss,
    familyIds: FAMILIES.map((family) => family.id),
    installedVersion: pkg.dependencies['@uswds/uswds'],
  })
  if (problems.length > 0) {
    for (const problem of problems) process.stderr.write(`${problem}\n`)
    process.exit(1)
  }
  process.stdout.write(
    `check-deviations: ${parseRegister(register).length} deviation(s) registered and cited\n`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
