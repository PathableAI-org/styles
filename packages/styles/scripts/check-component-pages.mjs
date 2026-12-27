/**
 * Ties each component page (components/*.md, the source pages) to the styles
 * package it describes. The page is written by hand and is the specification;
 * this check fails when the page and the package disagree. A page may take
 * its examples from the HTML fixtures (fixtures/<slug>/) through placeholders
 * (components/README.md); the checks below then read the page as the styles
 * package ships it, with the fixtures in place.
 *
 * A page states guarantees: expected behaviour, each an `id` and a `claim`.
 * It does not say how they are tested. A test cites a guarantee, as
 * `<page>/<guarantee-id>`:
 *   - a story play function, with `guarantee(step, id, …)`
 *     (src/stories/shared/guarantee.ts).
 *
 * There are two stages, because they need different inputs.
 *
 * A page has one of four kinds, which decide its front matter and sections.
 * A `component` page declares `implementations` (per package: behaviour and
 * visibility), and what it needs follows from its styles implementation:
 *   - static and public in styles: `styles-class` and `variants`, and the sections
 *     When to use, Example, Variants, Composition, Guarantees and The consumer
 *     owns. Everything below that is not marked otherwise applies to it.
 *   - `utility`, a family of USWDS utility classes (slug `utilities-<uswds
 *     slug>`): `uswds` and a non-empty `classes` list of class patterns
 *     (unprefixed USWDS names, plus any declared `pathable-` utility
 *     patterns), and the sections When to use, Example, Classes, Variants, States,
 *     Guarantees and The consumer owns, in that order.
 *   - `token`, a USWDS design token group (slug `tokens-<uswds path>`): `uswds`
 *     and no `classes`, and the sections When to use, Example, Values, Utilities,
 *     States, Guarantees and The consumer owns, in order.
 *     The public contract of both is the compiled CSS only: the pages
 *     document class names and the values they output, never a Sass API.
 *   - `settings`, how the build configures USWDS (slug `settings` or
 *     `settings-<name>`): `name`, `slug`, `kind` and `summary`, and an optional
 *     `uswds` link under /documentation/settings/. The first section is "Not
 *     public API", which says plainly that the settings are information only;
 *     a `settings-<name>` page also has "Values". A settings page is the one
 *     place that names Sass settings (`$theme-color-primary`), and it has no
 *     fixture, example, html block, `styles-class`, `variants`, `classes` or
 *     `guarantees`: nothing on it is a consumer contract, so there is nothing
 *     to cite from a test. It renders to the Storybook only.
 *   - any other component (interactive or internal in styles): `name`,
 *     `slug`, `kind`, `summary` and `implementations`, and the sections
 *     When to use, Guarantees and The consumer owns, with one `<!-- behaviour
 *     -->` marker. It is exempt from every rule below that reads CSS, fixtures
 *     or React; stage 1 checks its page-only rules and that its
 *     `implementations` agree with the `internal` folders
 *     (`internalFolderProblems`). components/README.md has the rules.
 * `utility` and `token` pages have no `styles-class` and no `variants` (both
 * are rejected), because they describe unprefixed USWDS names rather than one
 * `pathable-*` component with modifiers. The class of a variant, the variant
 * rules and the "every modifier is a variant" rule are therefore for a
 * component static and public in styles only. A page of any of the three kinds that names a `--custom-property` in
 * prose or in a guarantee claim fails, because no custom property is public. Every other rule applies
 * to all three kinds: the guarantees, the
 * title and summary paragraph, no `usa-` anywhere, exactly one html example,
 * and every class in an html example (fixtures included) being a class
 * selector in the compiled CSS, so a utility class the package does not emit
 * is reported as a defect.
 *
 * A page may cite a `pathable-` utility class (one in dist/utilities.css outside
 * a pseudo-class argument, with or without a `hover:` style prefix) only when
 * a page's `classes` declares it, in prose, an html block, a fixture or a
 * guarantee claim. `<name>` placeholders in `classes` match `[a-z0-9-]+`.
 *
 * The rules that read only the pages (the front matter schema, the title,
 * the sections, the example count, no custom property named, the claim
 * rules) are `pageProblems` in @pathableai/component-pages, and the link
 * rule is the separate async `linkProblems`; the package has its own `check`
 * (components/README.md, "Checking pages"). Stage 1 runs `pageProblems`
 * and `linkProblems` here too, with the rules below that need the compiled CSS, the rendered
 * page or the claims check.
 *
 * Stage 1, `pnpm --filter @pathableai/styles check:component-pages`, needs the
 * built stylesheet (dist/styles.css). It proves:
 *   - every placeholder resolves: each fixture it names exists, package
 *     blocks are well formed and, for a component the React package covers,
 *     each state has a React example fixtures/<slug>/<state>.jsx, except a
 *     state the page declares in `react.client-only`;
 *   - a page with placeholders shows every fixture in its folder, and a page
 *     whose component the React package covers has placeholders;
 *   - the front matter has the known fields and the body the required sections;
 *     a static page must declare `accessibility`, its claim declaration,
 *     which @pathableai/component-docs/claims-declaration validates (declaring it
 *     enrolls the component; docs/testing/accessibility-claims.md), and a
 *     static page without one is reported; a static
 *     page may also declare `react` (`export` and a `props` list of
 *     `name` and `description`, and a `react: { prop, value }` binding on each
 *     variant value); this check reads their shape only, as the React build
 *     requires them, and compares them with the built types, for a covered
 *     page (components/README.md);
 *   - the class, every non-default variant's `styles` binding, every class in
 *     the markup examples (fixtures included) and every class named in prose
 *     is a class selector
 *     in the compiled CSS; every variant value has a `description` and a
 *     `styles` binding (`none` for the default, otherwise a modifier class of
 *     the page's class, `<class>--<value>`, or an element modifier named for
 *     the value, `<class>__<element>--<value>`); a default variant has no modifier class, unless
 *     its axis sets `default-modifier: true`, which then requires that rule; every
 *     root modifier (`<class>--*`) the CSS has for the class is bound by a variant value (static);
 *     the Variants table is generated from these, so it is not compared;
 *   - the body's summary paragraph agrees with the front
 *     matter, and no page names a custom property in prose or a claim;
 *   - no guarantee claim is cut short by a YAML comment: a claim containing
 *     " #" (a hex colour, say) must be quoted;
 *   - the built consumer entry point, components/SKILL.md, exists, starts with
 *     Agent Skill front matter with a `name` and a `description`, links only to
 *     files inside the package that `files` ships, and names only
 *     `@pathableai/styles` imports that resolve through `exports` to a built file;
 *   - the "Catalog scope" table of components/README.md lists the USWDS
 *     catalog (`USWDS_CATALOG`) exactly, each row but those of
 *     `NOT_INCLUDED_ALLOWED` is "Included", and every page interactive in any
 *     package has a public React implementation.
 * It does not look at play functions.
 *
 * Stage 2, `… check:component-pages:executed`, needs the records the Storybook
 * test-runner writes during `pnpm test:storybook-styles`
 * (apps/storybook/test-results/component-pages/). It proves:
 *   - every guarantee id a play function executed exists.
 * It reads what ran, not the story source, so a `guarantee()` call that never
 * executes counts for nothing. A record left by an earlier run is not trusted:
 * one of a story the built Storybook no longer has is ignored, and one older
 * than the build is an error (see `currentRecords`).
 *
 * Neither stage proves that a citing test's assertions are sufficient for the
 * claim. Components without a page are counted, not failed.
 *
 *   node scripts/check-component-pages.mjs              stage 1
 *   node scripts/check-component-pages.mjs --executed   stage 2
 *   … --trace   also print which test cites each guarantee (with --executed,
 *               play functions included)
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import postcss from 'postcss'
import { parse } from 'yaml'
import selectorParser from 'postcss-selector-parser'

import {
  internalClassesBySlug,
  reactOnlyOutputProblems,
} from '@pathableai/component-docs/react-only'
import { coverageOf } from '@pathableai/component-docs/sources'
import {
  STORYBOOK_BLOCKS,
  behaviourOfPage,
  pageSources,
  readStylesManifest,
  reactRuleProblems,
} from '@pathableai/component-docs/write'
import {
  declarationErrors,
  enrolled,
} from '@pathableai/component-docs/claims-declaration'
import {
  readUtilityClasses,
  undeclaredUtilityClasses,
  undeclaredUtilityMessage,
  utilityPatterns,
} from '@pathableai/component-docs/utilities'

import {
  ComponentDocsError,
  ENTRY_POINT_OUTPUT as entryPointOutput,
  accessibilityProblems,
  codeBlocks,
  render,
  shownStates,
  frontMatterProblems,
  implementationOf,
  isComponentPage,
  isInteractiveAnywhere,
  isPublicIn,
  isReactOnly,
  isStaticPublic,
  isStylesBinding,
  isText,
  isUswdsKind,
  isValue,
  isVariant,
  linkProblems,
  pageProblems,
  parseFrontMatter,
  readPages,
  showsReactBehaviour,
} from '@pathableai/component-pages'

const packageRoot = resolve(import.meta.dirname, '..')
const repoRoot = resolve(packageRoot, '../..')
const compiledCss = join(packageRoot, 'dist/styles.css')
const utilitiesCss = join(packageRoot, 'dist/utilities.css')
const executedDir = join(
  repoRoot,
  'apps/storybook/test-results/component-pages',
)
const storybookIndex = join(
  repoRoot,
  'apps/storybook/storybook-static/index.json',
)

/** Whether the page documents unprefixed USWDS names rather than one component. */
const isUswdsPage = (page) => isUswdsKind(page.data.kind)

/** Whether the page documents the USWDS build settings (information only). */
const isSettingsPage = (page) => page.data.kind === 'settings'

const list = (value) => (Array.isArray(value) ? value : [])

// ---------------------------------------------------------------------------
// Compiled CSS
// ---------------------------------------------------------------------------

/** The class names a selector list names, anywhere in it (`:is()` and `:not()` included). */
export function classesInSelector(selector) {
  const classes = new Set()
  selectorParser((selectors) => {
    selectors.walkClasses((node) => classes.add(node.value))
  }).processSync(selector)
  return classes
}

/**
 * Parses compiled CSS into the facts the checks use: every class that appears
 * in a rule's selector. Comments are not rules, so a class named only in a
 * comment is not found.
 */
export function readCss(css) {
  const classes = new Set()

  postcss.parse(css).walkRules((rule) => {
    for (const name of classesInSelector(rule.selector)) classes.add(name)
  })
  return { classes }
}

/** The `.css` files under `dir`, skipping the folder `skip`; none when `dir` is missing. */
function cssFilesUnder(dir, skip) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory())
      return path === skip ? [] : cssFilesUnder(path, skip)
    return entry.name.endsWith('.css') ? [path] : []
  })
}

/**
 * The internal classes of each internal stylesheet of the built styles package
 * (`dist/internal/<slug>.css`), by page slug: the shared computation
 * (internalClassesBySlug), over the public CSS under `publicDir`. Empty when
 * the package has no internal folder.
 */
export function readInternalClassesBySlug(
  dir = join(packageRoot, 'dist/internal'),
  publicDir = join(packageRoot, 'dist'),
) {
  const internalCss = cssFilesUnder(dir, undefined).map((file) => [
    basename(file, '.css'),
    readFileSync(file, 'utf8'),
  ])
  return internalClassesBySlug(
    internalCss,
    cssFilesUnder(publicDir, dir).map((file) => readFileSync(file, 'utf8')),
  )
}

/**
 * The classes the internal stylesheets of the built styles package define
 * (`dist/internal/*.css`) that no public CSS defines; none when the package
 * has no internal folder.
 */
export function readInternalClasses(dir, publicDir) {
  const classes = new Set()
  for (const defined of readInternalClassesBySlug(dir, publicDir).values()) {
    for (const name of defined) classes.add(name)
  }
  return classes
}

/** The `pathable-` utility classes cited in `text`, as written. */
export const citedUtilityClasses = (text) =>
  new Set(
    [...text.matchAll(/(?<![\w:-])((?:[a-z-]+:)?pathable-[a-z0-9-]+)/gu)].map(
      (match) => match[1].replace(/-+$/u, ''),
    ),
  )

/** The modifiers (`class--modifier`) the CSS has for a class. */
export const modifiersOf = (css, className) =>
  [...css.classes]
    .filter((name) => name.startsWith(`${className}--`))
    .map((name) => name.slice(className.length + 2))

// ---------------------------------------------------------------------------
// Stage 1: the page against the compiled CSS
// ---------------------------------------------------------------------------

/**
 * The code blocks in `language`, as the Markdown parser reads them: a fence of
 * any length, as the generator writes one around code that holds backticks.
 */
const fencedBlocks = (body, language) => codeBlocks(body, language)

/**
 * The rules that read the rendered page and the claims declaration; the
 * page-only rules are pageProblems and the link rule is linkProblems.
 */
function checkClaimsDeclaration(page, errors, facts) {
  const { slug } = page
  // The messages name the page file; the caller adds it, so drop it here.
  errors.push(
    ...declarationErrors(
      { ...page, file: `${slug}.md` },
      facts.fixturesRoot ? { fixturesRoot: facts.fixturesRoot } : undefined,
    ).map((error) => error.replace(`${slug}.md: `, '')),
  )
}

/** No consumer-facing page mentions a `usa-` class. */
function checkUsaClasses(page, errors) {
  if (/\busa-/u.test(page.markdown)) {
    errors.push('consumer-facing pages must not mention usa-* classes')
  }
}

function checkVariants(page, css, errors) {
  const { data } = page
  const cls = data['styles-class']
  const bound = new Set()

  for (const variant of list(data.variants).filter(isVariant)) {
    const { axis } = variant
    const hasModifier = variant['default-modifier']
    for (const entry of variant.values.filter(isValue)) {
      const label = `variant "${axis}=${entry.value}"`
      const { styles } = entry
      if (!isText(styles)) continue
      const modifier = `${cls}--${entry.value}`
      if (entry.value === variant.default) {
        if (hasModifier === true && !css.classes.has(modifier)) {
          errors.push(
            `${label}: default-modifier is set but there is no .${modifier} rule`,
          )
        }
        if (hasModifier !== true && css.classes.has(modifier)) {
          errors.push(
            `${label}: the default has a .${modifier} rule, so it is not the default`,
          )
        }
        continue
      }
      if (
        isStylesBinding(styles, cls, entry.value) &&
        !css.classes.has(styles)
      ) {
        errors.push(`${label}: no .${styles} rule in the compiled CSS`)
      }
      bound.add(styles)
    }
  }

  const defaults = new Set(
    list(data.variants)
      .filter((variant) => variant?.['default-modifier'] === true)
      .map((variant) => `${cls}--${variant.default}`),
  )
  for (const modifier of modifiersOf(css, cls)) {
    const className = `${cls}--${modifier}`
    if (!bound.has(className) && !defaults.has(className)) {
      errors.push(
        `the compiled CSS has .${className}, which no variant value binds in its styles field`,
      )
    }
  }
}

function checkNames(page, css, errors) {
  for (const markup of fencedBlocks(page.body, 'html')) {
    for (const [, classes] of markup.matchAll(/class="([^"]*)"/gu)) {
      for (const className of classes.split(/\s+/u).filter(Boolean)) {
        if (!css.classes.has(className)) {
          errors.push(
            `the html example uses .${className}, which the compiled CSS does not define`,
          )
        }
      }
    }
  }

  const prose = page.body.replace(/^```[\s\S]*?^```$/gmu, '')
  const named = (pattern) =>
    new Set([...prose.matchAll(pattern)].map((match) => match[1]))
  for (const className of named(/`(pathable-[a-z0-9-]+)`/gu)) {
    if (!css.classes.has(className)) {
      errors.push(
        `the page names \`${className}\`, which the compiled CSS does not define`,
      )
    }
  }
}

/** Reports each undeclared PathAble utility class the body or a claim cites. */
function checkUtilityCitations(page, facts, errors) {
  if (!facts.utilities) return
  const text = [
    page.body,
    ...list(page.data.guarantees).map((guarantee) => guarantee?.claim ?? ''),
  ].join('\n')
  for (const name of undeclaredUtilityClasses(
    citedUtilityClasses(text),
    facts.utilities,
    facts.utilityPatterns ?? [],
  )) {
    errors.push(undeclaredUtilityMessage(name))
  }
}

/**
 * Renders a source page as the styles package ships it and checks its
 * placeholders. Returns { page, errors }: `page` is the rendered page, ready
 * for checkPage (with the source kept as `page.source`), or undefined when
 * the placeholders do not resolve. The rendered page keeps the source's
 * front matter data, since the rendered Markdown strips the `accessibility`
 * and `react` declarations that checkPage validates.
 */
export function renderForCheck(page, given) {
  // The React coverage rule runs here, where the check gathers a page's
  // inputs, as the generator does; the renderer only reports its problems.
  const sources = {
    ...given,
    problems: reactRuleProblems(page, given.fixtures, given.examples),
    storybookBlocks: STORYBOOK_BLOCKS,
  }
  const errors = []
  let markdown
  try {
    markdown = render(page, 'styles', sources)
    if (sources.examples) render(page, 'react', sources)
    // The Storybook page turns each state into a story export name. A settings
    // page has no fixtures but still renders to the Storybook.
    if (sources.fixtures.size > 0 || page.data?.kind === 'settings') {
      render(page, 'storybook', sources)
    }
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    return { errors: error.problems }
  }
  const converted = markdown !== page.markdown
  // A page the React coverage (a fixture folder with .jsx examples) holds but that has no placeholders
  // fails the React render above.
  if (converted) {
    // Coverage is by state name, so two states that share markup are each
    // checked for their own placeholder.
    const shown = shownStates(page, 'styles', sources)
    for (const state of sources.fixtures.keys()) {
      if (!shown.has(state)) {
        errors.push(
          `fixtures/${page.slug}/${state}.html is not shown: add "<!-- examples -->" (or "<!-- example: ${state} -->")`,
        )
      }
    }
  }
  return {
    page: {
      ...page,
      ...parseFrontMatter(markdown),
      data: page.data,
      markdown,
      source: page.markdown,
    },
    errors,
  }
}

/**
 * The problems of the styles bindings of a React-only page's variant values:
 * a binding other than `none` must name a class its internal stylesheet
 * (`dist/internal/<slug>.css`) defines. `classes` is that stylesheet's
 * internal classes.
 */
export function reactOnlyBindingProblems(page, classes) {
  const problems = []
  for (const variant of page.data?.variants ?? []) {
    for (const entry of variant?.values ?? []) {
      const styles =
        typeof entry?.styles === 'string' ? entry.styles.trim() : ''
      if (styles === '' || styles === 'none' || classes.has(styles)) continue
      problems.push(
        `variant "${variant.axis}=${entry.value}": the styles binding "${styles}" is not a class that dist/internal/${page.slug}.css defines`,
      )
    }
  }
  return problems
}

/**
 * The problems of the rendered output of a React-only page: its React page and
 * its Storybook output (MDX and stories) print no Class column and name no
 * internal class in a code panel (reactOnlyOutputProblems). `given` holds the
 * page's gathered sources, with its `behaviour`. A page that does not render
 * reports the render's problems.
 */
export function reactOnlyPageProblems(page, given, internalClasses) {
  const sources = {
    ...given,
    problems: reactRuleProblems(page, given.fixtures, given.examples),
    storybookBlocks: STORYBOOK_BLOCKS,
  }
  const outputs = []
  try {
    outputs.push([`react/${page.slug}.md`, render(page, 'react', sources)])
    const { mdx, stories } = render(page, 'storybook', sources)
    outputs.push([`${page.slug}.mdx`, mdx])
    if (stories !== undefined) {
      outputs.push([`${page.slug}.stories.tsx`, stories])
    }
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    return error.problems
  }
  return outputs.flatMap(([file, text]) =>
    reactOnlyOutputProblems({ file, slug: page.slug, text, internalClasses }),
  )
}

/** Every stage 1 disagreement between one page and the package, as messages. */
export function checkPage(page, facts) {
  // The page-only rules read the page as written, not as rendered.
  const markdown = page.source ?? page.markdown
  const source = {
    file: page.file,
    slug: page.slug,
    markdown,
    data: page.data,
    body: parseFrontMatter(markdown).body,
  }
  const pageOnly = () =>
    pageProblems([source]).map((problem) => problem.message)

  const errors = frontMatterProblems(source).map((problem) => problem.message)
  checkClaimsDeclaration(page, errors, facts)
  if (errors.length) return errors

  if (isComponentPage(page) && !isStaticPublic(page, 'styles')) {
    // A component not static and public in styles is exempt from the static-page rules: it has no
    // class, variants, example or fixture to compare with the compiled CSS.
    // Its folder agreement is checked across pages (internalFolderProblems).
    return pageOnly()
  }

  if (isSettingsPage(page)) {
    // Nothing on a settings page is checked against the CSS: it is not API.
    errors.push(...pageOnly())
    checkUsaClasses(page, errors)
    return errors
  }

  const cls = page.data['styles-class']
  if (!isUswdsPage(page) && !facts.css.classes.has(cls)) {
    errors.push(`styles-class "${cls}" has no rule in the compiled CSS`)
  }
  if (!isUswdsPage(page)) checkVariants(page, facts.css, errors)
  checkNames(page, facts.css, errors)
  errors.push(...pageOnly())
  checkUsaClasses(page, errors)
  checkUtilityCitations(page, facts, errors)

  return errors
}

// ---------------------------------------------------------------------------
// Stage 1: the internal folders
// ---------------------------------------------------------------------------

/**
 * The internal folders, by package, relative to the repository root. A folder
 * named `internal` marks the implementation of a page as internal
 * (components/README.md, "Internal implementations").
 */
export const INTERNAL_FOLDERS = {
  styles: ['packages/styles/src/internal', 'packages/styles/dist/internal'],
  react: ['packages/react/src/internal'],
}

/**
 * The packages whose internal folder already held other code before the
 * convention: packages/react/src/internal/ holds shared helpers of public
 * components (alert, form-field, resolvers). There an entry is constrained
 * only when the slug has a component page that is not static and public in
 * that package and is either interactive in some package or declares that
 * package internal (any other page's entry is a shared helper).
 */
const SHARED_FOLDERS = new Set(['react'])

/**
 * The page slug an entry of an internal folder belongs to: its base name
 * without a leading `_` and, for a file, without its extension. Undefined for
 * a file that is not a source or a build output (a source map, a dotfile).
 */
export function internalSlugOf(name, isDirectory) {
  if (name.startsWith('.') || name.endsWith('.map')) return undefined
  const base = isDirectory ? name : name.replace(/(?:\.d)?\.[a-z]+$/u, '')
  return base.replace(/^_/u, '') || undefined
}

/**
 * The entries of each package's internal folders under `root`, as
 * `{ styles, react }`: a Map of slug to the path of an entry, relative to
 * `root`. A package with no internal folder has an empty Map.
 */
export function readInternalEntries(root = repoRoot) {
  return Object.fromEntries(
    Object.entries(INTERNAL_FOLDERS).map(([name, folders]) => {
      const entries = new Map()
      for (const folder of folders) {
        const dir = join(root, folder)
        if (!existsSync(dir)) continue
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const slug = internalSlugOf(entry.name, entry.isDirectory())
          if (slug && !entries.has(slug)) {
            entries.set(slug, `${folder}/${entry.name}`)
          }
        }
      }
      return [name, entries]
    }),
  )
}

/**
 * The disagreements between the pages' `implementations` and the internal
 * folders, as `{ file, message }`. `entries` is what readInternalEntries
 * returns. A package declared `internal` needs an entry for the page's slug;
 * a package declared `public` or not declared (or a page of another kind)
 * must have none; an entry no interactive page declares internal is an orphan.
 */
export function internalFolderProblems(pages, entries) {
  const problems = []
  const declared = (page, name) => implementationOf(page, name)?.visibility
  for (const [name, folders] of Object.entries(INTERNAL_FOLDERS)) {
    const where = folders.join(' or ')
    const found = entries[name] ?? new Map()
    const constrained = (slug) =>
      !SHARED_FOLDERS.has(name) ||
      pages.some(
        (page) =>
          page.slug === slug &&
          isComponentPage(page) &&
          !isStaticPublic(page, name) &&
          (isInteractiveAnywhere(page) ||
            implementationOf(page, name)?.visibility === 'internal'),
      )
    for (const page of pages) {
      const visibility = declared(page, name)
      const file = page.file ?? `${page.slug}.md`
      if (visibility === 'internal' && !found.has(page.slug)) {
        problems.push({
          file,
          message: `implementations.${name}.visibility is internal, but ${where} has no entry for "${page.slug}"`,
        })
      } else if (
        visibility !== 'internal' &&
        found.has(page.slug) &&
        constrained(page.slug)
      ) {
        const entry = found.get(page.slug)
        problems.push({
          file,
          message: isComponentPage(page)
            ? `${entry} is an internal ${name} implementation, but the page ${
                visibility === undefined
                  ? `does not declare ${name} in "implementations"`
                  : `declares implementations.${name}.visibility as ${visibility}`
              }: declare it internal, or move the entry out of the internal folder`
            : `${entry} is an internal ${name} implementation, but only a component page may have an internal implementation: declare implementations.${name}.visibility as internal, or move the entry out of the internal folder`,
        })
      }
    }
    for (const [slug, path] of found) {
      const owner = pages.find((page) => page.slug === slug)
      if (!owner && !SHARED_FOLDERS.has(name)) {
        problems.push({
          file: path,
          message: `an internal ${name} entry with no component page "${slug}.md": add a component page that declares implementations.${name}.visibility as internal, or remove the entry`,
        })
      }
    }
  }
  return problems
}

/** The component names of the USWDS 3.14.0 component overview. */
const USWDS_CATALOG = [
  'Accordion',
  'Alert',
  'Banner',
  'Breadcrumb',
  'Button',
  'Button group',
  'Card',
  'Character count',
  'Checkbox',
  'Collection',
  'Combo box',
  'Data visualizations',
  'Date picker',
  'Date range picker',
  'File input',
  'Footer',
  'Form',
  'Header',
  'Icon',
  'Icon list',
  'Identifier',
  'In-page navigation',
  'Input mask',
  'Input prefix/suffix',
  'Language selector',
  'Link',
  'List',
  'Memorable date',
  'Modal',
  'Pagination',
  'Process list',
  'Prose',
  'Radio buttons',
  'Range slider',
  'Search',
  'Select',
  'Side navigation',
  'Site alert',
  'Step indicator',
  'Summary box',
  'Table',
  'Tag',
  'Text input',
  'Time picker',
  'Tooltip',
  'Typography',
  'Validation',
]

/** The catalog rows that need not be "Included". */
const NOT_INCLUDED_ALLOWED = new Set([
  'Data visualizations',
  'Identifier',
  'Typography',
])

/**
 * The problems of the "## Catalog scope" table in `readme`, the text of
 * components/README.md: a catalog component it does not list, a name outside
 * the catalog or listed twice, and a row that has to be "Included" and is not.
 */
export function catalogScopeProblems(readme) {
  const section =
    readme.split(/^## /mu).find((part) => /^Catalog scope\r?\n/u.test(part)) ??
    ''
  const rows = section
    .split('\n')
    .filter((line) => line.startsWith('|'))
    // The header row and the delimiter row.
    .slice(2)
    .map((line) => line.split('|').map((cell) => cell.trim()))
  const problems = []
  const listed = new Set()
  for (const [, name] of rows) {
    if (!USWDS_CATALOG.includes(name)) {
      problems.push(`lists "${name}", which is not in the USWDS catalog`)
    } else if (listed.has(name)) {
      problems.push(`lists "${name}" more than once`)
    }
    listed.add(name)
  }
  for (const name of USWDS_CATALOG) {
    if (!listed.has(name)) problems.push(`is missing "${name}"`)
  }
  return [
    ...problems.map((problem) => `the Catalog scope table ${problem}`),
    ...rows
      .filter(
        ([, name, scope = '']) =>
          !NOT_INCLUDED_ALLOWED.has(name) && !scope.startsWith('Included'),
      )
      .map(([, name]) => `the Catalog scope row "${name}" must be "Included"`),
  ].map((problem) => `components/README.md: ${problem}`)
}

/** A problem for each of `pages` interactive in any package without a public React implementation. */
export function interactiveReactProblems(pages) {
  return pages
    .filter((page) => isInteractiveAnywhere(page) && !isPublicIn(page, 'react'))
    .map(
      (page) =>
        `${page.file}: an interactive component page must declare its React implementation "visibility: public"`,
    )
}

/**
 * The problems of the component pages that name no React implementation but
 * have React examples (`fixtures/<slug>/*.jsx`): no React check may expect
 * examples from a page the React package does not implement. `coverage` is
 * what coverageOf returns.
 */
export function reactExampleProblems(pages, coverage) {
  return pages
    .filter(
      (page) =>
        isComponentPage(page) &&
        implementationOf(page, 'react') === undefined &&
        coverage.has(page.slug),
    )
    .map(
      (page) =>
        `${page.file ?? `${page.slug}.md`}: fixtures/${page.slug} has React examples, but the page declares no React implementation: declare implementations.react or remove the examples`,
    )
}

/** Looks a cited id up; returns the guarantee, or a message saying what is wrong. */
function resolveId(pages, id) {
  const [slug, guaranteeId, ...extra] = String(id).split('/')
  if (!slug || !guaranteeId || extra.length > 0) {
    return { error: 'which is not "<page>/<guarantee-id>"' }
  }
  const page = pages.find((candidate) => candidate.slug === slug)
  if (!page) return { error: `but there is no component page "${slug}.md"` }
  const guarantee = list(page.data.guarantees).find(
    (candidate) => candidate?.id === guaranteeId,
  )
  if (!guarantee) {
    return { error: `but ${slug}.md has no guarantee "${guaranteeId}"` }
  }
  return { guarantee }
}

// ---------------------------------------------------------------------------
// Stage 1: the consumer entry point (components/SKILL.md)
// ---------------------------------------------------------------------------

const PACKAGE_NAME = '@pathableai/styles'

/** The front matter of the entry point as `{ data }`, or `{ error }`. */
export function entryPointFrontMatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/u)
  if (!match) return { error: 'it must start with YAML front matter' }
  try {
    const data = parse(match[1])
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return { error: 'the front matter must be a YAML mapping' }
    }
    return { data }
  } catch (error) {
    return { error: `the front matter is not valid YAML: ${error.message}` }
  }
}

/** The text with every fenced code block removed, and those blocks apart. */
function splitFences(markdown) {
  const fenced = []
  const prose = markdown.replace(
    /^[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gmu,
    (whole, fence, code) => {
      fenced.push(code)
      return ''
    },
  )
  return { prose, fenced }
}

/** The relative Markdown link targets of the text, without anchors. */
export function relativeLinkTargets(markdown) {
  const { prose } = splitFences(markdown)
  return [...prose.matchAll(/\]\(\s*<?([^)\s>]+)/gu)]
    .map((match) => match[1])
    .filter((target) => !/^(?:https?:|mailto:|#)/iu.test(target))
    .map((target) => target.split('#')[0])
    .filter(Boolean)
}

/**
 * The `@pathableai/styles` specifiers the entry point names in code: `@import`
 * lines in code blocks and inline code. One with a `<…>` placeholder is
 * skipped.
 */
export function packageSpecifiers(markdown) {
  const { prose, fenced } = splitFences(markdown)
  const code = [
    ...fenced,
    ...[...prose.matchAll(/`([^`\n]+)`/gu)].map((match) => match[1]),
  ]
  const found = new Set()
  for (const text of code) {
    for (const [token] of text.matchAll(/@pathableai\/styles[^\s'"`;)]*/gu)) {
      const specifier = token.replace(/[.,:]+$/u, '')
      if (specifier.includes('<')) continue
      if (
        specifier !== PACKAGE_NAME &&
        !specifier.startsWith(`${PACKAGE_NAME}/`)
      )
        continue
      found.add(specifier)
    }
  }
  return [...found]
}

/**
 * The package file a subpath resolves to through an `exports` map, as Node
 * resolves it: an exact key, else the longest `*` pattern that matches. Returns
 * a path relative to the package, or undefined.
 */
export function resolveExport(exportsMap, subpath) {
  const exact = exportsMap[subpath]
  if (typeof exact === 'string') return exact
  let best
  for (const [key, target] of Object.entries(exportsMap)) {
    const star = key.indexOf('*')
    if (star === -1 || typeof target !== 'string') continue
    const prefix = key.slice(0, star)
    const suffix = key.slice(star + 1)
    if (
      subpath.length >= key.length - 1 &&
      subpath.startsWith(prefix) &&
      subpath.endsWith(suffix) &&
      (!best || prefix.length > best.prefix.length)
    ) {
      best = {
        prefix,
        value: target.replaceAll(
          '*',
          subpath.slice(prefix.length, subpath.length - suffix.length),
        ),
      }
    }
  }
  return best?.value
}

/**
 * Every disagreement between the built entry point and the package, as
 * messages. `packageJson` is the parsed manifest; `exists(path)` says whether
 * an absolute path exists; `root` is the package directory.
 */
export function checkEntryPoint(markdown, { packageJson, exists, root }) {
  const errors = []
  const { data, error } = entryPointFrontMatter(markdown)
  if (error) errors.push(error)
  else {
    for (const field of ['name', 'description']) {
      if (typeof data[field] !== 'string' || data[field].trim() === '') {
        errors.push(`the front matter needs a non-empty "${field}"`)
      }
    }
  }

  const shipped = packageJson.files ?? []
  const dir = join(root, 'components')
  for (const target of new Set(relativeLinkTargets(markdown))) {
    const path = resolve(dir, decodeURI(target))
    const inside = relative(root, path)
    if (
      inside === '' ||
      inside.startsWith('..') ||
      inside.split(sep)[0] === '..'
    ) {
      errors.push(`the link "${target}" leaves the package`)
    } else if (!exists(path)) {
      errors.push(
        `the link "${target}" resolves to ${inside}, which does not exist`,
      )
    } else if (
      !shipped.some((entry) => {
        const name = entry.replace(/^\.\//u, '').replace(/\/+$/u, '')
        const file = inside.split(sep).join('/')
        return file === name || file.startsWith(`${name}/`)
      })
    ) {
      errors.push(
        `the link "${target}" resolves to ${inside}, which the package "files" does not ship`,
      )
    }
  }

  for (const specifier of packageSpecifiers(markdown)) {
    const subpath = `.${specifier.slice(PACKAGE_NAME.length)}`
    const file = resolveExport(packageJson.exports ?? {}, subpath)
    if (file === undefined) {
      errors.push(`"${specifier}" is not exported by the package "exports"`)
    } else if (!exists(resolve(root, file))) {
      errors.push(
        `"${specifier}" resolves to ${file}, which does not exist in the built package`,
      )
    }
  }
  return errors
}

/** Reads the built entry point and checks it; a missing file is an error. */
export function checkBuiltEntryPoint() {
  const path = join(packageRoot, 'components', entryPointOutput)
  if (!existsSync(path)) {
    return [
      `${relative(repoRoot, path)} is missing; run pnpm --filter @pathableai/styles build first`,
    ]
  }
  return checkEntryPoint(readFileSync(path, 'utf8'), {
    packageJson: JSON.parse(
      readFileSync(join(packageRoot, 'package.json'), 'utf8'),
    ),
    exists: existsSync,
    root: packageRoot,
  }).map((error) => `components/${entryPointOutput}: ${error}`)
}

// ---------------------------------------------------------------------------
// Stage 2: the pages against what the Storybook test run executed
// ---------------------------------------------------------------------------

/** Every stage 2 disagreement, as messages. `records` is one entry per story. */
export function checkExecuted(pages, records) {
  const errors = []
  const executed = records.flatMap((record) =>
    list(record.guarantees).map((entry) => ({ ...entry, story: record.story })),
  )

  for (const { id, story } of executed) {
    const { error } = resolveId(pages, id)
    if (error) errors.push(`story ${story} executed "${id}", ${error}`)
  }
  return errors
}

// ---------------------------------------------------------------------------
// Trace
// ---------------------------------------------------------------------------

/** The traceability table: page → guarantee → the tests that cite it. */
export function renderTrace(pages, records) {
  const lines = []
  for (const page of pages) {
    lines.push(`${page.data.name} (${page.file})`)
    for (const guarantee of list(page.data.guarantees)) {
      const id = `${page.slug}/${guarantee.id}`
      lines.push(`  ${guarantee.id}: ${guarantee.claim}`)
      const cited = [
        ...(records ?? [])
          .filter((record) =>
            list(record.guarantees).some((entry) => entry.id === id),
          )
          .map((record) => `play   ${record.story}`),
      ]
      for (const line of cited) lines.push(`    ${line}`)
      if (cited.length === 0) {
        lines.push(
          records
            ? '    (no test)'
            : '    (play functions not read without --executed)',
        )
      }
    }
  }
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Facts: what the repository contains
// ---------------------------------------------------------------------------

/**
 * The denominator for coverage: wrapper files named after a class the
 * compiled CSS defines (`pathable-card.scss` and `.pathable-card`). That
 * leaves out partials and the bundle files that only forward other wrappers.
 */
export const wrapperComponents = (fileNames, css) =>
  fileNames
    .map((file) => basename(file, '.scss'))
    .filter((name) => css.classes.has(name))

async function readUtilityCss() {
  if (!existsSync(utilitiesCss)) {
    throw new Error(
      `${relative(repoRoot, utilitiesCss)} is missing; run pnpm --filter @pathableai/styles build first`,
    )
  }
  return readUtilityClasses(await readFile(utilitiesCss, 'utf8'))
}

async function readCompiledCss() {
  if (!existsSync(compiledCss)) {
    throw new Error(
      `${relative(repoRoot, compiledCss)} is missing; run pnpm --filter @pathableai/styles build first`,
    )
  }
  return readCss(await readFile(compiledCss, 'utf8'))
}

/**
 * Keeps the records that describe the built Storybook. The test-runner only
 * overwrites the record of a story it runs, so the directory can hold records
 * left by an earlier run: of a story since deleted or renamed, or written
 * before the Storybook was last built (for example when only a filtered run
 * followed the build). A record of a story the build no longer has is dropped.
 * A record older than the build is an error, because it may claim coverage
 * the current code does not have.
 */
export function currentRecords(records, build) {
  const errors = []
  const current = []
  for (const { record, writtenAt } of records) {
    if (!build.storyIds.has(record.story)) continue
    if (writtenAt < build.builtAt) {
      errors.push(
        `the record of story ${record.story} is older than the Storybook build: delete ${relative(repoRoot, executedDir)} and run pnpm test:storybook-styles again`,
      )
      continue
    }
    current.push(record)
  }
  return { records: current, errors }
}

function readRecords() {
  if (!existsSync(executedDir)) {
    throw new Error(
      `${relative(repoRoot, executedDir)} is missing; run pnpm test:storybook-styles first`,
    )
  }
  if (!existsSync(storybookIndex)) {
    throw new Error(
      `${relative(repoRoot, storybookIndex)} is missing; run pnpm build:docs first`,
    )
  }
  const index = JSON.parse(readFileSync(storybookIndex, 'utf8'))
  return currentRecords(
    readdirSync(executedDir)
      .filter((file) => file.endsWith('.json'))
      .map((file) => {
        const path = join(executedDir, file)
        return {
          record: JSON.parse(readFileSync(path, 'utf8')),
          writtenAt: statSync(path).mtimeMs,
        }
      }),
    {
      storyIds: new Set(Object.keys(index.entries)),
      builtAt: statSync(storybookIndex).mtimeMs,
    },
  )
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

async function main() {
  const flags = new Set(process.argv.slice(2))
  // `--page=<slug>` checks one page at stage 1, for work on a single page.
  const only = process.argv
    .slice(2)
    .find((flag) => flag.startsWith('--page='))
    ?.slice('--page='.length)
  const allPages = readPages()
  const pages = only ? allPages.filter((page) => page.slug === only) : allPages
  if (only && pages.length === 0) {
    throw new Error(`no component page "${only}.md"`)
  }
  const errors = []
  let records
  let summary

  if (flags.has('--executed')) {
    const read = readRecords()
    records = read.records
    errors.push(...read.errors, ...checkExecuted(pages, records))
    summary = `stage 2 (what ran): ${pages.length} page(s) checked against ${records.length} story records`
  } else {
    const css = await readCompiledCss()
    const utilities = await readUtilityCss()
    const patterns = utilityPatterns(allPages)
    errors.push(
      ...pages.flatMap((page) =>
        accessibilityProblems(page, { depth: 'presence' }).map(
          (problem) => `${problem.file}: ${problem.message}`,
        ),
      ),
    )
    const shown = new Set(pages.map((page) => page.file))
    errors.push(
      ...(await linkProblems(allPages))
        .filter((problem) => shown.has(problem.file))
        .map((problem) => `${problem.file}: ${problem.message}`),
    )
    const coverage = await coverageOf()
    const manifest = readStylesManifest(packageRoot)
    errors.push(...reactExampleProblems(allPages, coverage))
    errors.push(
      ...catalogScopeProblems(
        readFileSync(join(repoRoot, 'components/README.md'), 'utf8'),
      ),
      ...interactiveReactProblems(allPages),
    )
    errors.push(
      ...internalFolderProblems(allPages, readInternalEntries()).map(
        (problem) => `${problem.file}: ${problem.message}`,
      ),
    )
    const internalBySlug = readInternalClassesBySlug()
    const internalClasses = new Set(
      [...internalBySlug.values()].flatMap((defined) => [...defined]),
    )
    for (const page of pages) {
      if (isComponentPage(page) && !isStaticPublic(page, 'styles')) {
        // Nothing of such a page but a React-only page's output renders or
        // reads fixtures yet.
        const pageErrors = checkPage(page, {
          css,
          utilities,
          utilityPatterns: patterns,
        })
        if (pageErrors.length === 0 && isReactOnly(page)) {
          pageErrors.push(
            ...reactOnlyBindingProblems(
              page,
              internalBySlug.get(page.slug) ?? new Set(),
            ),
          )
        }
        if (pageErrors.length === 0 && isReactOnly(page)) {
          // The output is rendered only once the page's own bindings hold.
          pageErrors.push(
            ...reactOnlyPageProblems(
              page,
              {
                ...(await pageSources(page, coverage, () => manifest)),
                behaviour: behaviourOfPage(page),
              },
              internalClasses,
            ),
          )
        }
        errors.push(...pageErrors.map((error) => `${page.file}: ${error}`))
        continue
      }
      // A static page interactive in React renders its Behaviour section on
      // its React and Storybook pages, so it reads its specification too.
      const rendered = await pageSources(page, coverage, () => manifest).then(
        (sources) =>
          renderForCheck(
            page,
            showsReactBehaviour(page)
              ? { ...sources, behaviour: behaviourOfPage(page) }
              : sources,
          ),
        (error) => {
          if (!(error instanceof ComponentDocsError)) throw error
          return { errors: error.problems }
        },
      )
      errors.push(
        ...[
          ...rendered.errors,
          ...(rendered.page
            ? checkPage(rendered.page, {
                css,
                utilities,
                utilityPatterns: patterns,
              })
            : []),
        ].map((error) => `${page.file}: ${error}`),
      )
    }
    const components = wrapperComponents(
      readdirSync(join(packageRoot, 'src/pathable-component-wrappers')),
      css,
    )
    const withPage = new Set(pages.map((page) => page.data['styles-class']))
    const covered = components.filter((name) => withPage.has(name)).length
    const enrolledPages = pages.filter(enrolled).length
    errors.push(...checkBuiltEntryPoint())
    summary = `stage 1 (page against compiled CSS): ${pages.length} page(s) checked, ${enrolledPages} enrolled for accessibility claims; ${covered} of ${components.length} component wrapper stylesheets have a page`
  }

  for (const error of errors) console.error(`[component-pages] ${error}`)
  if (flags.has('--trace')) console.log(renderTrace(pages, records))
  console.log(`[component-pages] ${summary}`)
  if (errors.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(`[component-pages] ${error.message}`)
    process.exitCode = 1
  })
}
