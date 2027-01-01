import { dirname, join } from 'node:path'

import { NodeServices } from '@effect/platform-node'
import { assert, layer as liveLayer } from '@effect/vitest'
import { ALLOWED_CLIENT_MODULES } from '@pathableai/harness/client-modules'
import { Git } from '@pathableai/tooling/git'
import {
  PackCommandError,
  PackedPackage,
} from '@pathableai/tooling/packed-package'
import {
  Cause,
  Effect,
  Exit,
  FileSystem,
  Layer,
  PlatformError,
  Runtime,
} from 'effect'
import { TestConsole } from 'effect/testing'

import {
  checkPackedGuidance,
  frontmatterProblem,
  main,
  type PackedGuidance,
  SharedSources,
  SourcesFailed,
} from './check-agent-guidance.ts'

const skill = [
  '---',
  'name: pathable-react',
  'description: Use PathAble React.',
  '---',
  '',
  '# PathAble React',
  '',
  '[Button](references/components/button.md)',
  '[Class names](references/class-name.md)',
  'See @pathableai/styles/components/button.md#anchor.',
  '',
].join('\n')
const button = '# Button\n\n[Back](../../SKILL.md)\n'
const className = '# className\n'
const base = 'agent-guidance/pathable-react'
const stylesVersion = '1.2.3'
const clientModules = ALLOWED_CLIENT_MODULES

interface Input {
  readonly react: Record<string, string>
  readonly styles: Record<string, string>
  coverage: Array<string>
  tracked: Array<string>
  sources?: PackedGuidance['sources']
}

function baseline(): Input {
  return {
    react: {
      'package.json': JSON.stringify({
        files: ['dist', 'agent-guidance'],
        dependencies: { '@pathableai/styles': stylesVersion },
      }),
      'dist/index.js': 'export {}\n',
      ...Object.fromEntries(
        clientModules.map((file) => [file, "'use client'\nexport {}\n"]),
      ),
      'README.md': `See ${base}/SKILL.md.\n`,
      [`${base}/SKILL.md`]: skill,
      [`${base}/references/components/button.md`]: button,
      [`${base}/references/class-name.md`]: className,
    },
    styles: {
      'package.json': JSON.stringify({
        version: stylesVersion,
        exports: { './components/*': './components/*' },
      }),
      'components/button.md': '# Button\n[Skill](SKILL.md)\n',
      'components/SKILL.md': '# Skill\n',
    },
    coverage: ['button'],
    tracked: [],
  }
}

/** Writes both packages into a folder that lasts as long as the test. */
const writePackages = Effect.fnUntraced(function* (input: Input) {
  const fs = yield* FileSystem.FileSystem
  const root = yield* fs.makeTempDirectoryScoped({ prefix: 'guidance-test-' })
  const roots = { react: join(root, 'react'), styles: join(root, 'styles') }
  for (const name of ['react', 'styles'] as const) {
    for (const [file, contents] of Object.entries(input[name])) {
      yield* fs.makeDirectory(dirname(join(roots[name], file)), {
        recursive: true,
      })
      yield* fs.writeFileString(join(roots[name], file), contents)
    }
  }
  return roots
})

const generatedGuidance = () =>
  new Map(
    Object.entries(baseline().react).filter(([file]) =>
      file.startsWith('agent-guidance/'),
    ),
  )

const run = Effect.fnUntraced(function* (mutate?: (input: Input) => void) {
  const input = baseline()
  mutate?.(input)
  const roots = yield* writePackages(input)
  return yield* checkPackedGuidance({
    reactRoot: roots.react,
    stylesRoot: roots.styles,
    coverage: input.coverage,
    generated: generatedGuidance(),
    tracked: input.tracked,
    sources: input.sources,
  })
})

function assertReports(problems: ReadonlyArray<string>, pattern: RegExp) {
  assert.ok(
    problems.some((problem) => pattern.test(problem)),
    `expected a problem matching ${pattern}; got ${JSON.stringify(problems)}`,
  )
}

/** The text of a file of the baseline React package. */
const textOf = (files: Record<string, string>, file: string) =>
  String(files[file])

/** The parsed manifest of the React package being built. */
const manifestOf = (input: Input) =>
  JSON.parse(textOf(input.react, 'package.json')) as Record<string, unknown>

liveLayer(Layer.provideMerge(PackedPackage.layer, NodeServices.layer))(
  'agent guidance check',
  (it) => {
    it.effect('passes on a well-formed pair of packages', () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* run(), [])
      }),
    )

    it('accepts CRLF skill front matter', () => {
      const crlf = skill.replace(/\n/gu, '\r\n')
      assert.strictEqual(frontmatterProblem(crlf), undefined)
    })

    it.effect('reports an extra front matter key', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/SKILL.md`] = skill.replace(
            'description:',
            'license: MIT\ndescription:',
          )
        })
        assertReports(problems, /only name and description/u)
      }),
    )

    it.effect('reports an entry point of 8 KiB or more', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/SKILL.md`] = `${skill}${'x'.repeat(8 * 1024)}\n`
        })
        assertReports(problems, /below 8 KiB/u)
      }),
    )

    it.effect('reports a broken relative link in the React guidance', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/references/components/button.md`] +=
            '[Gone](missing.md)\n'
        })
        assertReports(problems, /broken relative link to missing\.md/u)
      }),
    )

    it.effect('reports a broken relative link in the styles guidance', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['components/button.md'] += '[Gone](nope.md)\n'
        })
        assertReports(
          problems,
          /components\/button\.md has a broken relative link/u,
        )
      }),
    )

    it.effect('reports a link that leaves the package', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/SKILL.md`] += '[Out](../../../package.json)\n'
        })
        assertReports(problems, /leaves the package/u)
      }),
    )

    it.effect(
      'reports a styles reference that is not in the styles package',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.react[`${base}/SKILL.md`] +=
              "require.resolve('@pathableai/styles/components/gone.md')\n"
          })
          assertReports(problems, /components\/gone\.md, whose export target/u)
        }),
    )

    const exportsOf = (exports: Record<string, unknown>) =>
      JSON.stringify({ version: stylesVersion, exports })

    const reference = (path: string) => `See @pathableai/styles/${path}\n`

    it.effect('accepts an exported pattern subpath whose target exists', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['package.json'] = exportsOf({
            './css/*': './dist/css/*',
          })
          input.styles['dist/css/button.css'] = '.a{}\n'
          input.react[`${base}/SKILL.md`] += reference('css/button.css')
        })
        assert.deepStrictEqual(
          problems.filter((p) => /css/u.test(p)),
          [],
        )
      }),
    )

    it.effect('accepts an exported exact subpath whose target exists', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['package.json'] = exportsOf({
            './theme': './dist/theme-default.css',
          })
          input.styles['dist/theme-default.css'] = '.a{}\n'
          input.react[`${base}/SKILL.md`] += reference('theme')
        })
        assert.deepStrictEqual(
          problems.filter((p) => /theme/u.test(p)),
          [],
        )
      }),
    )

    it.effect('reports a subpath whose export target is conditional', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['package.json'] = exportsOf({
            './theme': { default: './dist/theme-default.css' },
          })
          input.styles['dist/theme-default.css'] = '.a{}\n'
          input.react[`${base}/SKILL.md`] += reference('theme')
        })
        assertReports(problems, /theme, which is not exported/u)
      }),
    )

    it.effect(
      'reports a packed file that the exports map does not expose',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/css/button.css'] = '.a{}\n'
            input.react[`${base}/SKILL.md`] += reference('dist/css/button.css')
          })
          assertReports(problems, /not exported by the packed styles package/u)
        }),
    )

    it.effect('reports an exported subpath whose target file is missing', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['package.json'] = exportsOf({
            './css/*': './dist/css/*',
          })
          input.react[`${base}/SKILL.md`] += reference('css/gone.css')
        })
        assertReports(
          problems,
          /export target \.\/dist\/css\/gone\.css is not a file/u,
        )
      }),
    )

    it.effect('reports a missing covered component page', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.coverage = ['button', 'card']
        })
        assertReports(problems, /missing card/u)
      }),
    )

    it.effect('reports an uncovered component page', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/references/components/extra.md`] = '# Extra\n'
        })
        assertReports(problems, /uncovered extra/u)
      }),
    )

    it.effect('reports committed generated guidance', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.tracked = [
            'packages/react/agent-guidance/pathable-react/SKILL.md',
          ]
        })
        assertReports(problems, /must not be committed/u)
      }),
    )

    it.effect('reports a guidance file the generator does not write', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.react[`${base}/references/notes.md`] = '# Notes\n'
        })
        assertReports(problems, /notes\.md is not written by the generator/u)
      }),
    )

    it.effect(
      'reports a guidance file that differs from the generator output',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.react[`${base}/references/class-name.md`] = '# Edited\n'
          })
          assertReports(
            problems,
            /class-name\.md differs from what the generator/u,
          )
        }),
    )

    const internalCss =
      '.pathable-accordion-internal { display: block; }\n.pathable-accordion-internal__panel:hover { color: red; }\n'

    it.effect(
      'passes when the styles package has an internal folder no guidance names',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    it.effect(
      'does not treat a public class the internal CSS only references as internal',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/components.css'] =
              '.usa-sr-only { position: absolute; }\n'
            input.styles['dist/internal/accordion.css'] =
              `${internalCss}.pathable-accordion-internal .usa-sr-only { margin: 0; }\n`
            input.styles['components/button.md'] =
              '# Button\n[Skill](SKILL.md)\nUse `usa-sr-only`.\n'
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    it.effect(
      'does not read a file extension in an @import as an internal class',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] =
              `@import url("../base.css");\n@media (min-width: 40em) { .pathable-accordion-internal { color: red; } }\n`
            input.styles['components/button.md'] =
              '# Button\n[Skill](SKILL.md)\nWrite the css file and use `.css` rules.\n'
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    it.effect('reports an internal class named in a packed styles page', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['dist/internal/accordion.css'] = internalCss
          input.styles['components/button.md'] =
            '# Button\n[Skill](SKILL.md)\nUse `pathable-accordion-internal__panel`.\n'
        })
        assertReports(
          problems,
          /components\/button\.md names the internal class pathable-accordion-internal__panel/u,
        )
      }),
    )

    it.effect('reports an internal class named in packed React guidance', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['dist/internal/accordion.css'] = internalCss
          input.react[`${base}/references/components/button.md`] =
            `${button}\nClass pathable-accordion-internal.\n`
        })
        assertReports(
          problems,
          /references\/components\/button\.md names the internal class pathable-accordion-internal\b/u,
        )
      }),
    )

    it.effect(
      'does not report a public class that only starts like an internal one',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.styles['components/button.md'] =
              '# Button\n[Skill](SKILL.md)\nUse `pathable-accordion-internal-plus`.\n'
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    const accordionPage = {
      slug: 'accordion',
      data: {
        kind: 'component',
        implementations: {
          styles: { behaviour: 'interactive', visibility: 'internal' },
        },
      },
      markdown: '# Accordion\n',
    }

    const buttonPage = {
      slug: 'button',
      data: {
        kind: 'component',
        implementations: {
          styles: { behaviour: 'static', visibility: 'public' },
        },
      },
      markdown: '# Button\n',
    }

    const fixtureOf = (folder: string, source: string) => ({
      folder,
      fixtures: new Map([['default', { source }]]),
    })

    it.effect(
      'passes when only the component that declares the internal implementation uses its class',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = {
              pages: [accordionPage, buttonPage],
              fixtures: [
                fixtureOf(
                  'accordion',
                  '<div class="pathable-accordion-internal"></div>',
                ),
                fixtureOf(
                  'button',
                  '<button class="pathable-button"></button>',
                ),
              ],
            }
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    it.effect(
      'reports an internal class planted in another component fixture',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = {
              pages: [accordionPage, buttonPage],
              fixtures: [
                fixtureOf(
                  'button',
                  '<button class="pathable-button pathable-accordion-internal__panel"></button>',
                ),
              ],
            }
          })
          assertReports(
            problems,
            /fixtures\/button\/default\.html names the internal class pathable-accordion-internal__panel/u,
          )
        }),
    )

    it.effect(
      'reports an internal class planted in another component page',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = {
              pages: [
                accordionPage,
                {
                  ...buttonPage,
                  markdown: '# Button\nUse `pathable-accordion-internal`.\n',
                },
              ],
              fixtures: [],
            }
          })
          assertReports(
            problems,
            /components\/pages\/button\.md names the internal class pathable-accordion-internal\b/u,
          )
        }),
    )

    it.effect(
      'reports an internal class in a component whose page does not declare the internal implementation',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = {
              pages: [{ ...accordionPage, data: buttonPage.data }],
              fixtures: [
                fixtureOf(
                  'accordion',
                  '<div class="pathable-accordion-internal"></div>',
                ),
              ],
            }
          })
          assertReports(
            problems,
            /fixtures\/accordion\/default\.html names the internal class pathable-accordion-internal\b/u,
          )
        }),
    )

    const reactOnlyPage = {
      slug: 'button',
      data: {
        kind: 'component',
        implementations: {
          styles: { behaviour: 'interactive', visibility: 'internal' },
          react: { behaviour: 'interactive', visibility: 'public' },
        },
      },
      markdown: '# Button\n',
    }

    const reactOnlySources = { pages: [reactOnlyPage], fixtures: [] }

    const reactOnlyPath = `${base}/references/components/button.md`

    it.effect(
      'passes the packed React page of a React-only page with no Class column and no internal class',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = reactOnlySources
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    it.effect(
      'reports a Class column planted in the packed React page of a React-only page',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.sources = reactOnlySources
            input.react[reactOnlyPath] =
              `${button}\n| Axis | Value | Class | React | What it is for |\n| --- | --- | --- | --- | --- |\n| size | \`large\` | none | \`size="large"\` | Bigger. |\n`
          })
          assertReports(
            problems,
            /references\/components\/button\.md has a table with a Class column, but the output of the React-only page "button" prints no Class column/u,
          )
        }),
    )

    it.effect(
      'does not report a Class column on the packed React page of another page',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.sources = { pages: [buttonPage], fixtures: [] }
            input.react[reactOnlyPath] =
              `${button}\n| Axis | Class |\n| --- | --- |\n| size | none |\n`
          })
          assert.ok(!problems.some((problem) => /Class column/u.test(problem)))
        }),
    )

    it.effect(
      'reports an internal class planted in a jsx code panel of a React-only page',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.styles['dist/internal/accordion.css'] = internalCss
            input.sources = reactOnlySources
            input.react[reactOnlyPath] =
              `${button}\n\`\`\`jsx\n<div className="pathable-accordion-internal" />\n\`\`\`\n`
          })
          assertReports(
            problems,
            /references\/components\/button\.md names the internal class pathable-accordion-internal, which is not public API: internal classes stay out of guidance/u,
          )
        }),
    )

    const togglePage = {
      slug: 'button',
      data: {
        kind: 'component',
        implementations: {
          styles: { behaviour: 'static', visibility: 'public' },
          react: { behaviour: 'interactive', visibility: 'public' },
        },
      },
      markdown: '# Button\n',
    }

    it.effect(
      'reports a packed React page with no Behaviour section for a page interactive in React and static in styles',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.sources = { pages: [togglePage], fixtures: [] }
          })
          assertReports(
            problems,
            /references\/components\/button\.md has no "### Behaviour" section/u,
          )
        }),
    )

    it.effect('passes a packed React page with the Behaviour section', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.sources = { pages: [togglePage], fixtures: [] }
          input.react[reactOnlyPath] = `${button}\n### Behaviour\n\nText.\n`
        })
        assert.ok(!problems.some((problem) => /Behaviour/u.test(problem)))
      }),
    )

    const withDependency =
      (range: string, section = 'dependencies') =>
      (input: Input) => {
        const manifest = manifestOf(input)
        delete manifest['dependencies']
        manifest[section] = { '@pathableai/styles': range }
        input.react['package.json'] = JSON.stringify(manifest)
      }

    it.effect(
      'reports a styles range that is not the exact packed version',
      () =>
        Effect.gen(function* () {
          for (const range of [
            '^1.2.3',
            '~1.2.3',
            '>=1.2.3',
            '1.2.4',
            'workspace:*',
          ]) {
            assertReports(
              yield* run(withDependency(range)),
              /names @pathableai\/styles .* in dependencies; it must name exactly the packed version 1\.2\.3/u,
            )
          }
        }),
    )

    it.effect(
      'reports a non-exact styles range in another dependency section',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            withDependency(stylesVersion)(input)
            const manifest = manifestOf(input)
            manifest['peerDependencies'] = { '@pathableai/styles': '^1.2.3' }
            input.react['package.json'] = JSON.stringify(manifest)
          })
          assertReports(problems, /\^1\.2\.3 in peerDependencies/u)
        }),
    )

    it.effect('reports a styles range when the packed version is null', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          input.styles['package.json'] = JSON.stringify({
            version: null,
            exports: { './components/*': './components/*' },
          })
        })
        assert.deepStrictEqual(problems, [
          'The packed React manifest names @pathableai/styles 1.2.3 in dependencies; it must name exactly the packed version null',
        ])
      }),
    )

    it.effect('reports a packed React manifest with no styles dependency', () =>
      Effect.gen(function* () {
        const problems = yield* run((input) => {
          const manifest = manifestOf(input)
          delete manifest['dependencies']
          input.react['package.json'] = JSON.stringify(manifest)
        })
        assertReports(problems, /must depend on @pathableai\/styles/u)
      }),
    )

    it.effect(
      'reports a use client directive in a packed module that is not allowed',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.react['dist/components/Card/Card.js'] =
              '"use client";\nexport {}\n'
          })
          assertReports(
            problems,
            /'use client' directive in dist\/components\/Card\/Card\.js, which is not one of the allowed/u,
          )
        }),
    )

    it.effect('reports an allowed client module that lost its directive', () =>
      Effect.gen(function* () {
        const [lost] = clientModules
        assert(lost !== undefined)
        const problems = yield* run((input) => {
          input.react[lost] = 'export {}\n'
        })
        assertReports(
          problems,
          new RegExp(
            `no 'use client' directive in ${lost.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&')}`,
            'u',
          ),
        )
      }),
    )

    it.effect(
      'ignores a use client string that is not a leading directive',
      () =>
        Effect.gen(function* () {
          const problems = yield* run((input) => {
            input.react['dist/components/Card/Card.js'] =
              "export const x = 'use client'\n// 'use client'\n"
          })
          assert.deepStrictEqual(problems, [])
        }),
    )

    const entry = `${base}/SKILL.md`

    const skillWith = (from: string, to: string) => (input: Input) => {
      input.react[entry] = skill.replace(from, to)
    }

    it.effect.each([
      {
        kind: 'a missing SKILL.md',
        mutate: (input: Input) => {
          delete input.react[entry]
        },
        problem: `${base}/SKILL.md is missing from the packed React package`,
      },
      {
        kind: 'no front matter',
        mutate: (input: Input) => {
          input.react[entry] = '# PathAble React\n'
        },
        problem: `${base}/SKILL.md must start with YAML front matter`,
      },
      {
        kind: 'an invalid front matter line',
        mutate: skillWith('description:', 'oops\ndescription:'),
        problem: `${base}/SKILL.md has an invalid front matter line: oops`,
      },
      {
        kind: 'a wrong front matter name',
        mutate: skillWith('name: pathable-react', 'name: other'),
        problem: `${base}/SKILL.md has the front matter name "other", not "pathable-react"`,
      },
      {
        kind: 'an empty front matter description',
        mutate: skillWith('description: Use PathAble React.', 'description:'),
        problem: `${base}/SKILL.md has an empty front matter description`,
      },
      {
        kind: 'a manifest that does not publish the guidance',
        mutate: (input: Input) => {
          input.react['package.json'] = JSON.stringify({
            ...manifestOf(input),
            files: ['dist'],
          })
        },
        problem: 'The React package manifest must publish agent-guidance',
      },
      {
        kind: 'a manifest that publishes AGENTS.md',
        mutate: (input: Input) => {
          input.react['package.json'] = JSON.stringify({
            ...manifestOf(input),
            files: ['dist', 'agent-guidance', 'AGENTS.md'],
          })
        },
        problem:
          'The React package must not publish the contributor-scoped AGENTS.md name',
      },
      {
        kind: 'a README without the skill path',
        mutate: (input: Input) => {
          input.react['README.md'] = '# React\n'
        },
        problem: `The React README must point consumers to ${base}/SKILL.md`,
      },
      {
        kind: 'an export target outside the styles package',
        mutate: (input: Input) => {
          input.styles['package.json'] = exportsOf({
            './theme': '../theme.css',
          })
          input.styles['../theme.css'] = '.a{}\n'
          input.react[entry] += reference('theme')
        },
        problem: `${base}/SKILL.md references @pathableai/styles/theme, whose export target ../theme.css is not a file in the packed styles package`,
      },
      {
        kind: 'a generated file that is not packed',
        mutate: (input: Input) => {
          delete input.react[`${base}/references/class-name.md`]
        },
        problem: `${base}/references/class-name.md is written by the generator but not packed`,
      },
    ])('reports $kind', ({ mutate, problem }) =>
      Effect.gen(function* () {
        assert.include(yield* run(mutate), problem)
      }),
    )

    it.effect('fails on a packed manifest that is not JSON', () =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(
          run((input) => {
            input.react['package.json'] = '{'
          }),
        )
        assert.strictEqual(error._tag, 'ManifestInvalidJson')
      }),
    )

    it.effect.each(['react', 'styles'] as const)(
      'fails on a packed %s manifest that starts with a byte order mark',
      (name) =>
        Effect.gen(function* () {
          const error = yield* Effect.flip(
            run((input) => {
              input[name]['package.json'] =
                `\uFEFF${input[name]['package.json']}`
            }),
          )
          assert.strictEqual(error._tag, 'ManifestInvalidJson')
        }),
    )

    it.effect('fails on a packed manifest that does not match the schema', () =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(
          run((input) => {
            input.styles['package.json'] = '[]'
          }),
        )
        assert.strictEqual(error._tag, 'ManifestDecodeError')
      }),
    )

    /** What makes a dependency of the program fail. */
    interface Failures {
      readonly packFailure?: PackCommandError
      readonly readFailure?: SourcesFailed
      readonly fileSystem?: Partial<FileSystem.FileSystem>
    }

    /**
     * Runs the program over the two packages of `input`, standing them in for what
     * `pnpm pack` and extraction would give, and returns its exit and what it
     * printed to each stream.
     */
    const runProgram = Effect.fnUntraced(function* (
      input: Input,
      { packFailure, readFailure, fileSystem }: Failures = {},
    ) {
      const fs = yield* FileSystem.FileSystem
      const roots = yield* writePackages(input)
      const packedPackage = Layer.effect(
        PackedPackage,
        Effect.gen(function* () {
          const real = yield* PackedPackage
          return PackedPackage.of({
            ...real,
            pack: (_cwd, packageName) =>
              packFailure
                ? Effect.fail(packFailure)
                : Effect.succeed(packageName),
            extract: (tarball) =>
              Effect.succeed(
                tarball === '@pathableai/react' ? roots.react : roots.styles,
              ),
          })
        }),
      ).pipe(Layer.provide(PackedPackage.layer))
      return yield* Effect.gen(function* () {
        const exit = yield* main.pipe(
          Effect.provide(
            Layer.mergeAll(
              packedPackage,
              Git.layerTest({
                'ls-files -- packages/react/agent-guidance/ packages/styles/components/':
                  input.tracked.map((path) => `${path}\n`).join(''),
              }),
              readFailure
                ? Layer.succeed(
                    SharedSources,
                    SharedSources.of({
                      reactPackageRoot: Effect.succeed(roots.react),
                      read: Effect.fail(readFailure),
                    }),
                  )
                : SharedSources.layerTest(roots.react, {
                    coverage: input.coverage,
                    generated: generatedGuidance(),
                    pages: input.sources?.pages ?? [],
                    fixtures: input.sources?.fixtures ?? [],
                  }),
            ),
          ),
          Effect.provideService(FileSystem.FileSystem, {
            ...fs,
            ...fileSystem,
          }),
          Effect.exit,
        )
        return {
          exit,
          stdout: yield* TestConsole.logLines,
          stderr: yield* TestConsole.errorLines,
        }
      }).pipe(Effect.provide(Layer.fresh(TestConsole.layer)))
    })

    /** `runProgram`, with the exit as the code the process would end with. */
    const observe = Effect.fnUntraced(function* (
      input: Input,
      failures?: Failures,
    ) {
      const { exit, stdout, stderr } = yield* runProgram(input, failures)
      return {
        code: Exit.match(exit, {
          onSuccess: () => 0,
          onFailure: (cause) =>
            Runtime.getErrorExitCode(Cause.squash(cause)) ?? 1,
        }),
        stdout,
        stderr,
      }
    })

    it.effect('exits 0 with the success line on standard output', () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* observe(baseline()), {
          code: 0,
          stdout: [
            '[agent-guidance] Packed guidance passed: 3 React files, 1 components',
          ],
          stderr: [],
        })
      }),
    )

    it.effect('exits 1 with each problem on standard error', () =>
      Effect.gen(function* () {
        const input = baseline()
        input.tracked = ['packages/styles/components/button.md']
        input.coverage = ['button', 'card']
        assert.deepStrictEqual(yield* observe(input), {
          code: 1,
          stdout: [],
          stderr: [
            '[agent-guidance] packages/styles/components/button.md is generated guidance and must not be committed',
            '[agent-guidance] The packed React component pages are missing card',
          ],
        })
      }),
    )

    it.effect('exits 1 with a problem in the source fixtures', () =>
      Effect.gen(function* () {
        const input = baseline()
        input.styles['dist/internal/accordion.css'] = internalCss
        input.sources = {
          pages: [accordionPage, buttonPage],
          fixtures: [
            fixtureOf(
              'button',
              '<button class="pathable-accordion-internal__panel"></button>',
            ),
          ],
        }
        const { code, stdout, stderr } = yield* observe(input)
        assert.strictEqual(code, 1)
        assert.deepStrictEqual(stdout, [])
        assertReports(
          stderr.map(String),
          /fixtures\/button\/default\.html names the internal class pathable-accordion-internal__panel/u,
        )
      }),
    )

    it.effect('exits 1 when the React package is not built', () =>
      Effect.gen(function* () {
        const input = baseline()
        delete input.react[entry]
        assert.deepStrictEqual(yield* observe(input), {
          code: 1,
          stdout: [],
          stderr: [
            `[agent-guidance] ${base}/SKILL.md is generated at build time and is missing: run \`pnpm --filter @pathableai/styles build\` then \`pnpm --filter @pathableai/react build\` first`,
          ],
        })
      }),
    )

    it.effect('exits 1 when the shared sources cannot be read', () =>
      Effect.gen(function* () {
        const readFailure = new SourcesFailed({
          cause: new Error('no component pages'),
        })
        const { exit, stdout, stderr } = yield* runProgram(baseline(), {
          readFailure,
        })
        const error = yield* Effect.flip(exit)
        assert.strictEqual(error._tag, 'SourcesFailed')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
        assert.deepStrictEqual(stdout, [])
        assert.deepStrictEqual(stderr, ['[agent-guidance] no component pages'])
      }),
    )

    it.effect('exits 1 when it cannot create a temporary folder', () =>
      Effect.gen(function* () {
        const failure = PlatformError.systemError({
          _tag: 'PermissionDenied',
          module: 'FileSystem',
          method: 'makeTempDirectoryScoped',
        })
        const { exit, stdout, stderr } = yield* runProgram(baseline(), {
          fileSystem: {
            makeTempDirectoryScoped: () => Effect.fail(failure),
          },
        })
        const error = yield* Effect.flip(exit)
        assert.strictEqual(error._tag, 'FileUnavailable')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
        assert.deepStrictEqual(stdout, [])
        assert.deepStrictEqual(stderr, [
          `[agent-guidance] cannot use a temporary folder: ${failure.message}`,
        ])
      }),
    )

    it.effect('exits 1 when packing fails', () =>
      Effect.gen(function* () {
        const packFailure = new PackCommandError({
          packageName: '@pathableai/styles',
          cwd: '/repository',
          exitCode: 1,
          stdout: '',
          stderr: 'no disk space',
        })
        assert.deepStrictEqual(yield* observe(baseline(), { packFailure }), {
          code: 1,
          stdout: [],
          stderr: [
            '[agent-guidance] Packing @pathableai/styles in /repository exited with code 1: no disk space',
          ],
        })
      }),
    )
  },
)
