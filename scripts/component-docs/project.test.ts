// The TypeScript project held in memory: it resolves and reads a package of
// which no file is on disk, and the props check on it finds what the check on
// the real host does (react-props.test.ts).

import { assert, describe, it } from '@effect/vitest'
import { ComponentDocsError } from '@pathableai/component-pages'
import { Effect } from 'effect'
import { existsSync } from 'node:fs'

import { TypeScriptProject } from './project.ts'
import { checkReactPropsIn } from './react-props.ts'

const folder = '/synthetic-app'
const react = `${folder}/node_modules/@pathableai/react`
const entry = `${react}/dist/index.d.ts`
const files = {
  [`${folder}/package.json`]: '{}',
  [`${react}/package.json`]: JSON.stringify({
    name: '@pathableai/react',
    types: './dist/index.d.ts',
  }),
  [`${react}/vendor/attrs.d.ts`]:
    'export interface Attrs { className?: string }\n',
  [entry]: `import type { Attrs } from '../vendor/attrs'
export declare function Widget(props: { label: string } & Attrs): null
`,
}

const page = (props: ReadonlyArray<string>) => ({
  slug: 'widget',
  file: 'widget.md',
  data: {
    kind: 'component',
    implementations: { react: { behaviour: 'static', visibility: 'public' } },
    react: {
      export: 'Widget',
      props: props.map((name) => ({ name, description: 'x' })),
    },
  },
})

describe('component docs: the in-memory TypeScript project', () => {
  it.effect('resolves the types entry and reads it with no file on disk', () =>
    Effect.gen(function* () {
      const project = yield* TypeScriptProject
      assert.isFalse(existsSync(folder))
      assert.strictEqual(project.resolveTypesEntry(folder), entry)
      assert.isTrue(project.fileExists(entry))
      assert.isFalse(project.fileExists(import.meta.filename))
      const program = project.openProgram(entry)
      const source = program.getSourceFile(entry)
      assert.isDefined(source)
      const checker = program.getTypeChecker()
      const symbol = checker.getSymbolAtLocation(source)
      assert.isDefined(symbol)
      assert.deepStrictEqual(
        checker.getExportsOfModule(symbol).map(({ name }) => name),
        ['Widget'],
      )
    }).pipe(Effect.provide(TypeScriptProject.layerTest(files))),
  )

  it.effect('gives the props check its problems', () =>
    Effect.gen(function* () {
      const project = yield* TypeScriptProject
      const coverage = new Map([['widget', {}]])
      checkReactPropsIn(project, {
        pages: [page(['label'])],
        coverage,
        folder,
      })
      assert.throws(
        () =>
          checkReactPropsIn(project, {
            pages: [page(['label', 'ghost', 'className'])],
            coverage,
            folder,
          }),
        ComponentDocsError,
        'components/widget.md: declares prop `ghost`, which `Widget` does not export',
      )
      assert.throws(
        () =>
          checkReactPropsIn(project, {
            pages: [page(['label', 'className'])],
            coverage,
            folder,
          }),
        ComponentDocsError,
        'components/widget.md: declares prop `className`, which `Widget` does not export',
      )
    }).pipe(Effect.provide(TypeScriptProject.layerTest(files))),
  )
})
