import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import {
  checkPackedGuidance,
  frontmatterProblem,
} from './check-agent-guidance.mjs'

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
const clientModules = [
  'dist/components/Accordion/Accordion.js',
  'dist/components/Accordion/AccordionButton.js',
  'dist/components/Accordion/AccordionPanel.js',
  'dist/components/Button/ButtonToggle.js',
  'dist/components/Table/TableSortable.js',
]

function baseline() {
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

async function run(mutate) {
  const input = baseline()
  mutate?.(input)
  const root = await mkdtemp(join(tmpdir(), 'guidance-test-'))
  try {
    const roots = {}
    for (const name of ['react', 'styles']) {
      roots[name] = join(root, name)
      for (const [file, contents] of Object.entries(input[name])) {
        await mkdir(dirname(join(roots[name], file)), { recursive: true })
        await writeFile(join(roots[name], file), contents)
      }
    }
    const generated = new Map(
      Object.entries(baseline().react).filter(([file]) =>
        file.startsWith('agent-guidance/'),
      ),
    )
    return await checkPackedGuidance({
      reactRoot: roots.react,
      stylesRoot: roots.styles,
      coverage: input.coverage,
      generated,
      tracked: input.tracked,
      sources: input.sources,
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

function assertReports(problems, pattern) {
  assert.ok(
    problems.some((problem) => pattern.test(problem)),
    `expected a problem matching ${pattern}; got ${JSON.stringify(problems)}`,
  )
}

test('passes on a well-formed pair of packages', async () => {
  assert.deepEqual(await run(), [])
})

test('accepts CRLF skill front matter', () => {
  const crlf = skill.replace(/\n/gu, '\r\n')
  assert.equal(frontmatterProblem(crlf), undefined)
})

test('reports an extra front matter key', async () => {
  const problems = await run((input) => {
    input.react[`${base}/SKILL.md`] = skill.replace(
      'description:',
      'license: MIT\ndescription:',
    )
  })
  assertReports(problems, /only name and description/u)
})

test('reports an entry point of 8 KiB or more', async () => {
  const problems = await run((input) => {
    input.react[`${base}/SKILL.md`] = `${skill}${'x'.repeat(8 * 1024)}\n`
  })
  assertReports(problems, /below 8 KiB/u)
})

test('reports a broken relative link in the React guidance', async () => {
  const problems = await run((input) => {
    input.react[`${base}/references/components/button.md`] +=
      '[Gone](missing.md)\n'
  })
  assertReports(problems, /broken relative link to missing\.md/u)
})

test('reports a broken relative link in the styles guidance', async () => {
  const problems = await run((input) => {
    input.styles['components/button.md'] += '[Gone](nope.md)\n'
  })
  assertReports(problems, /components\/button\.md has a broken relative link/u)
})

test('reports a link that leaves the package', async () => {
  const problems = await run((input) => {
    input.react[`${base}/SKILL.md`] += '[Out](../../../package.json)\n'
  })
  assertReports(problems, /leaves the package/u)
})

test('reports a styles reference that is not in the styles package', async () => {
  const problems = await run((input) => {
    input.react[`${base}/SKILL.md`] +=
      "require.resolve('@pathableai/styles/components/gone.md')\n"
  })
  assertReports(problems, /components\/gone\.md, whose export target/u)
})

const exportsOf = (exports) =>
  JSON.stringify({ version: stylesVersion, exports })
const reference = (path) => `See @pathableai/styles/${path}\n`

test('accepts an exported pattern subpath whose target exists', async () => {
  const problems = await run((input) => {
    input.styles['package.json'] = exportsOf({ './css/*': './dist/css/*' })
    input.styles['dist/css/button.css'] = '.a{}\n'
    input.react[`${base}/SKILL.md`] += reference('css/button.css')
  })
  assert.deepEqual(
    problems.filter((p) => /css/u.test(p)),
    [],
  )
})

test('accepts an exported exact subpath whose target exists', async () => {
  const problems = await run((input) => {
    input.styles['package.json'] = exportsOf({
      './theme': './dist/theme-default.css',
    })
    input.styles['dist/theme-default.css'] = '.a{}\n'
    input.react[`${base}/SKILL.md`] += reference('theme')
  })
  assert.deepEqual(
    problems.filter((p) => /theme/u.test(p)),
    [],
  )
})

test('reports a subpath whose export target is conditional', async () => {
  const problems = await run((input) => {
    input.styles['package.json'] = exportsOf({
      './theme': { default: './dist/theme-default.css' },
    })
    input.styles['dist/theme-default.css'] = '.a{}\n'
    input.react[`${base}/SKILL.md`] += reference('theme')
  })
  assertReports(problems, /theme, which is not exported/u)
})

test('reports a packed file that the exports map does not expose', async () => {
  const problems = await run((input) => {
    input.styles['dist/css/button.css'] = '.a{}\n'
    input.react[`${base}/SKILL.md`] += reference('dist/css/button.css')
  })
  assertReports(problems, /not exported by the packed styles package/u)
})

test('reports an exported subpath whose target file is missing', async () => {
  const problems = await run((input) => {
    input.styles['package.json'] = exportsOf({ './css/*': './dist/css/*' })
    input.react[`${base}/SKILL.md`] += reference('css/gone.css')
  })
  assertReports(
    problems,
    /export target \.\/dist\/css\/gone\.css is not a file/u,
  )
})

test('reports a missing covered component page', async () => {
  const problems = await run((input) => {
    input.coverage = ['button', 'card']
  })
  assertReports(problems, /missing card/u)
})

test('reports an uncovered component page', async () => {
  const problems = await run((input) => {
    input.react[`${base}/references/components/extra.md`] = '# Extra\n'
  })
  assertReports(problems, /uncovered extra/u)
})

test('reports committed generated guidance', async () => {
  const problems = await run((input) => {
    input.tracked = ['packages/react/agent-guidance/pathable-react/SKILL.md']
  })
  assertReports(problems, /must not be committed/u)
})

test('reports a guidance file the generator does not write', async () => {
  const problems = await run((input) => {
    input.react[`${base}/references/notes.md`] = '# Notes\n'
  })
  assertReports(problems, /notes\.md is not written by the generator/u)
})

test('reports a guidance file that differs from the generator output', async () => {
  const problems = await run((input) => {
    input.react[`${base}/references/class-name.md`] = '# Edited\n'
  })
  assertReports(problems, /class-name\.md differs from what the generator/u)
})

const internalCss =
  '.pathable-accordion-internal { display: block; }\n.pathable-accordion-internal__panel:hover { color: red; }\n'

test('passes when the styles package has an internal folder no guidance names', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
  })
  assert.deepEqual(problems, [])
})

test('does not treat a public class the internal CSS only references as internal', async () => {
  const problems = await run((input) => {
    input.styles['dist/components.css'] =
      '.usa-sr-only { position: absolute; }\n'
    input.styles['dist/internal/accordion.css'] =
      `${internalCss}.pathable-accordion-internal .usa-sr-only { margin: 0; }\n`
    input.styles['components/button.md'] =
      '# Button\n[Skill](SKILL.md)\nUse `usa-sr-only`.\n'
  })
  assert.deepEqual(problems, [])
})

test('does not read a file extension in an @import as an internal class', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] =
      `@import url("../base.css");\n@media (min-width: 40em) { .pathable-accordion-internal { color: red; } }\n`
    input.styles['components/button.md'] =
      '# Button\n[Skill](SKILL.md)\nWrite the css file and use `.css` rules.\n'
  })
  assert.deepEqual(problems, [])
})

test('reports an internal class named in a packed styles page', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.styles['components/button.md'] =
      '# Button\n[Skill](SKILL.md)\nUse `pathable-accordion-internal__panel`.\n'
  })
  assertReports(
    problems,
    /components\/button\.md names the internal class pathable-accordion-internal__panel/u,
  )
})

test('reports an internal class named in packed React guidance', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.react[`${base}/references/components/button.md`] =
      `${button}\nClass pathable-accordion-internal.\n`
  })
  assertReports(
    problems,
    /references\/components\/button\.md names the internal class pathable-accordion-internal\b/u,
  )
})

test('does not report a public class that only starts like an internal one', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.styles['components/button.md'] =
      '# Button\n[Skill](SKILL.md)\nUse `pathable-accordion-internal-plus`.\n'
  })
  assert.deepEqual(problems, [])
})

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
const fixtureOf = (folder, source) => ({
  folder,
  fixtures: new Map([['default', { source }]]),
})

test('passes when only the component that declares the internal implementation uses its class', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.sources = {
      pages: [accordionPage, buttonPage],
      fixtures: [
        fixtureOf(
          'accordion',
          '<div class="pathable-accordion-internal"></div>',
        ),
        fixtureOf('button', '<button class="pathable-button"></button>'),
      ],
    }
  })
  assert.deepEqual(problems, [])
})

test('reports an internal class planted in another component fixture', async () => {
  const problems = await run((input) => {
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
})

test('reports an internal class planted in another component page', async () => {
  const problems = await run((input) => {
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
})

test('reports an internal class in a component whose page does not declare the internal implementation', async () => {
  const problems = await run((input) => {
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
})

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

test('passes the packed React page of a React-only page with no Class column and no internal class', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.sources = reactOnlySources
  })
  assert.deepEqual(problems, [])
})

test('reports a Class column planted in the packed React page of a React-only page', async () => {
  const problems = await run((input) => {
    input.sources = reactOnlySources
    input.react[reactOnlyPath] =
      `${button}\n| Axis | Value | Class | React | What it is for |\n| --- | --- | --- | --- | --- |\n| size | \`large\` | none | \`size="large"\` | Bigger. |\n`
  })
  assertReports(
    problems,
    /references\/components\/button\.md has a table with a Class column, but the output of the React-only page "button" prints no Class column/u,
  )
})

test('does not report a Class column on the packed React page of another page', async () => {
  const problems = await run((input) => {
    input.sources = { pages: [buttonPage], fixtures: [] }
    input.react[reactOnlyPath] =
      `${button}\n| Axis | Class |\n| --- | --- |\n| size | none |\n`
  })
  assert.ok(!problems.some((problem) => /Class column/u.test(problem)))
})

test('reports an internal class planted in a jsx code panel of a React-only page', async () => {
  const problems = await run((input) => {
    input.styles['dist/internal/accordion.css'] = internalCss
    input.sources = reactOnlySources
    input.react[reactOnlyPath] =
      `${button}\n\`\`\`jsx\n<div className="pathable-accordion-internal" />\n\`\`\`\n`
  })
  assertReports(
    problems,
    /references\/components\/button\.md names the internal class pathable-accordion-internal, which is not public API: internal classes stay out of guidance/u,
  )
})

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

test('reports a packed React page with no Behaviour section for a page interactive in React and static in styles', async () => {
  const problems = await run((input) => {
    input.sources = { pages: [togglePage], fixtures: [] }
  })
  assertReports(
    problems,
    /references\/components\/button\.md has no "### Behaviour" section/u,
  )
})

test('passes a packed React page with the Behaviour section', async () => {
  const problems = await run((input) => {
    input.sources = { pages: [togglePage], fixtures: [] }
    input.react[reactOnlyPath] = `${button}\n### Behaviour\n\nText.\n`
  })
  assert.ok(!problems.some((problem) => /Behaviour/u.test(problem)))
})

const withDependency =
  (range, section = 'dependencies') =>
  (input) => {
    const manifest = JSON.parse(input.react['package.json'])
    delete manifest.dependencies
    manifest[section] = { '@pathableai/styles': range }
    input.react['package.json'] = JSON.stringify(manifest)
  }

test('reports a styles range that is not the exact packed version', async () => {
  for (const range of ['^1.2.3', '~1.2.3', '>=1.2.3', '1.2.4', 'workspace:*']) {
    assertReports(
      await run(withDependency(range)),
      /names @pathableai\/styles .* in dependencies; it must name exactly the packed version 1\.2\.3/u,
    )
  }
})

test('reports a non-exact styles range in another dependency section', async () => {
  const problems = await run((input) => {
    withDependency(stylesVersion)(input)
    const manifest = JSON.parse(input.react['package.json'])
    manifest.peerDependencies = { '@pathableai/styles': '^1.2.3' }
    input.react['package.json'] = JSON.stringify(manifest)
  })
  assertReports(problems, /\^1\.2\.3 in peerDependencies/u)
})

test('reports a packed React manifest with no styles dependency', async () => {
  const problems = await run((input) => {
    const manifest = JSON.parse(input.react['package.json'])
    delete manifest.dependencies
    input.react['package.json'] = JSON.stringify(manifest)
  })
  assertReports(problems, /must depend on @pathableai\/styles/u)
})

test('reports a use client directive in a packed module that is not allowed', async () => {
  const problems = await run((input) => {
    input.react['dist/components/Card/Card.js'] = '"use client";\nexport {}\n'
  })
  assertReports(
    problems,
    /'use client' directive in dist\/components\/Card\/Card\.js, which is not one of the allowed/u,
  )
})

test('reports an allowed client module that lost its directive', async () => {
  const problems = await run((input) => {
    input.react[clientModules[2]] = 'export {}\n'
  })
  assertReports(
    problems,
    /no 'use client' directive in dist\/components\/Accordion\/AccordionPanel\.js/u,
  )
})

test('ignores a use client string that is not a leading directive', async () => {
  const problems = await run((input) => {
    input.react['dist/components/Card/Card.js'] =
      "export const x = 'use client'\n// 'use client'\n"
  })
  assert.deepEqual(problems, [])
})
