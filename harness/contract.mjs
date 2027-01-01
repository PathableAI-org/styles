/**
 * Ties each fixture folder to its component page and the compiled CSS.
 *
 *   node harness/contract.mjs [folder …]    default: every component folder
 *
 * It fails when:
 *   - a folder's name is not the slug of a page in components/;
 *   - a folder holds no fixture;
 *   - a React example (`<state>.jsx`) imports anything but a public export
 *     of @pathableai/react (react-examples.mjs), or sits in a static
 *     component's folder that has no example;
 *   - a folder with any React example has an HTML fixture without one, unless
 *     the page declares that state in `react.client-only`; or a declared state
 *     has no fixture or has an example;
 *   - a `pathable-*` class in a fixture is not in the `classes` of any module
 *     in @pathableai/styles/dist/css/manifest.json (a class without the prefix, such as
 *     the USWDS utility `margin-x-2`, is not checked here: the component-page
 *     check reads every class of a page's examples, fixtures included);
 *   - a `pathable-` utility class in a fixture (one in dist/utilities.css
 *     outside a pseudo-class argument, such as `pathable-margin-top-2` or
 *     `hover:pathable-bg-link`) is not declared by the `classes` front matter
 *     of any page: a fixture may show only a documented utility;
 *   - a non-default variant in the page's front matter has no fixture in the
 *     folder that uses its modifier class (a utility or token page has no
 *     variants, so this does not apply to it).
 *
 * The fixtures are read with `readFixtures` from `@pathableai/fixtures`, which
 * owns the folder layout and file names, the pairing of an example with a
 * fixture and the description comments: it throws on a malformed file.
 *
 * A folder is named after the slug of its page whatever the page's kind:
 * component pages, `utilities-<uswds slug>` and `tokens-<uswds path>`.
 *
 * Classes are read by parsing each fixture: only `class` attributes of
 * elements count, not `data-class` or similar attributes, and not markup
 * inside comments. Pages are read with `readPages` from
 * `@pathableai/component-pages`, as the component-page check reads them, and
 * the classes of the built CSS with `classesInCss` from
 * `@pathableai/component-docs/css-modules`.
 */

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import {
  readUtilityClasses,
  undeclaredUtilityClasses,
  undeclaredUtilityMessage,
  utilityPatterns,
} from '@pathableai/component-docs/utilities'
import {
  clientOnlyStates,
  needsReactExamples,
  readPages,
} from '@pathableai/component-pages'

import { internalCssPath, utilitiesCssPath } from './css.mjs'
import {
  checkClientOnly,
  checkOfficialFolder,
  checkReactCoverage,
  checkReactExample,
  readFixtures,
} from '@pathableai/fixtures'

import { fixturesFromArgv, foldersFromArgv } from './fixtures-root.mjs'
import {
  classOwners,
  classesIn,
  classesInCss,
} from '@pathableai/component-docs/css-modules'
import { readManifest } from './modules.mjs'
import { readPublicExports } from './react-examples.mjs'

export { classesIn }

/**
 * Checks one folder. `fixtures` maps file name to markup, `page` is the parsed
 * component page (or undefined) and `owners` is classOwners() of the manifest. `utility` is
 * `{ classes, patterns }`: the utility classes of dist/utilities.css and the
 * patterns every page declares (omitted: utility citations are not checked).
 * `internal` is the set of `pathable-` classes the page's internal stylesheet
 * defines (see internalClassesOf); such a class has no module in the manifest.
 * Returns errors.
 */
export function checkFolder(
  folder,
  fixtures,
  page,
  owners,
  utility,
  internal = new Set(),
) {
  if (!page) {
    return [
      `${folder}/: no component page components/pages/${folder}.md; a fixture folder must be named after a page slug`,
    ]
  }
  const errors = []
  if (fixtures.size === 0) errors.push(`${folder}/: holds no .html fixture`)

  const used = new Set()
  for (const [file, html] of fixtures) {
    const classes = classesIn(html)
    if (utility) {
      for (const name of undeclaredUtilityClasses(
        classes,
        utility.classes,
        utility.patterns,
      )) {
        errors.push(`${folder}/${file}: ${undeclaredUtilityMessage(name)}`)
      }
    }
    for (const name of classes) {
      used.add(name)
      if (
        name.startsWith('pathable-') &&
        !owners.has(name) &&
        !internal.has(name)
      ) {
        errors.push(
          `${folder}/${file}: .${name} is not defined by any module in dist/css/manifest.json`,
        )
      }
    }
  }

  // A utility or token page has no component class and no variants, so it has
  // no variant fixtures to demand.
  for (const variant of page.data.variants ?? []) {
    for (const entry of variant?.values ?? []) {
      if (entry.value === variant.default) continue
      const modifier = entry.styles
      if (!used.has(modifier)) {
        errors.push(
          `${folder}/: variant "${variant.axis}=${entry.value}" has no fixture using .${modifier}`,
        )
      }
    }
  }
  return errors
}

/**
 * The `pathable-` classes in the selectors of the internal stylesheet of the
 * page `slug` (`dist/internal/<slug>.css`); empty when the page has none.
 */
export function internalClassesOf(slug) {
  const path = internalCssPath(slug)
  if (path === undefined) return new Set()
  return classesInCss(readFileSync(path, 'utf8'))
}

/**
 * Checks the records `readFixtures` returned. `options.publicExports` injects
 * the set of public exports of @pathableai/react (tests); by default it is
 * read from the built package, and only when a folder has a React example.
 */
export function checkRecords(records, { publicExports } = {}) {
  const allPages = readPages()
  const pages = new Map(allPages.map((page) => [page.slug, page]))
  const utility = {
    classes: readUtilityClasses(readFileSync(utilitiesCssPath(), 'utf8')),
    patterns: utilityPatterns(allPages),
  }
  const owners = classOwners(readManifest())
  const needsExports = records.some(({ examples }) => examples.size > 0)
  const exportsOf = needsExports ? (publicExports ?? readPublicExports()) : null
  return records.flatMap(({ folder, fixtures: states, examples }) => {
    const fixtures = new Map(
      [...states].map(([state, { source }]) => [`${state}.html`, source]),
    )
    const htmlFiles = [...fixtures.keys()]
    const exampleFiles = [...examples.keys()].map((state) => `${state}.jsx`)
    const clientOnly = clientOnlyStates(pages.get(folder))
    return [
      ...checkFolder(
        folder,
        fixtures,
        pages.get(folder),
        owners,
        utility,
        internalClassesOf(folder),
      ),
      ...[...examples].flatMap(([state, { source }]) =>
        checkReactExample(folder, `${state}.jsx`, source, exportsOf),
      ),
      ...checkReactCoverage(folder, htmlFiles, exampleFiles, clientOnly),
      ...checkClientOnly(folder, htmlFiles, exampleFiles, clientOnly),
      ...checkOfficialFolder(
        folder,
        needsReactExamples(pages.get(folder) ?? {}),
        [...examples.keys()],
      ),
    ]
  })
}

/** Checks the named folders (every folder when none are named). */
export async function checkFolders(folders, root, options) {
  return checkRecords(readFixtures(root, { folders }), options)
}

async function main(argv) {
  const named = foldersFromArgv(argv)
  const records = readFixtures(fixturesFromArgv(argv), {
    folders: named,
  })
  const errors = checkRecords(records)
  for (const error of errors)
    process.stderr.write(`[fixtures:contract] ${error}\n`)
  process.stdout.write(
    `[fixtures:contract] ${records.length} folder(s) checked; ${errors.length} problem(s)\n`,
  )
  if (errors.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:contract] ${error.message}\n`)
    process.exitCode = 1
  })
}
