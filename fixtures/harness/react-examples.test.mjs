import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  OFFICIAL_FOLDERS_NEED_EXAMPLES,
  REACT_EXAMPLE_NAME,
  checkOfficialFolder,
  checkReactCoverage,
  checkReactExample,
  parseReactExample,
  readPublicExports,
} from './react-examples.mjs'

const exportsOf = new Set(['Alert', 'Button'])

const errorsOf = (source) => parseReactExample(source).errors

test('example file names are kebab-case states ending in .jsx', () => {
  assert.ok(REACT_EXAMPLE_NAME.test('no-actions.jsx'))
  assert.ok(!REACT_EXAMPLE_NAME.test('NoActions.jsx'))
  assert.ok(!REACT_EXAMPLE_NAME.test('default.tsx'))
  assert.ok(!REACT_EXAMPLE_NAME.test('default.html'))
})

test('imports then one JSX expression pass, with or without the leading semicolon', () => {
  assert.deepEqual(
    parseReactExample(
      `import { Alert } from '@pathableai/react'\n\n;<Alert heading="Saved"><p>Hi</p></Alert>\n`,
    ),
    { errors: [], imports: ['Alert'] },
  )
  assert.deepEqual(
    errorsOf(`import { Alert } from '@pathableai/react'\n<Alert />`),
    [],
  )
  assert.deepEqual(errorsOf(`;<p>Plain</p>`), [])
  assert.deepEqual(errorsOf(`<p>Plain</p>;`), [])
})

test('a parenthesised expression, a fragment and several imports pass', () => {
  assert.deepEqual(
    parseReactExample(
      `import { Alert } from '@pathableai/react'\nimport { Button as B } from '@pathableai/react'\n;(<><Alert /><B /></>)`,
    ),
    { errors: [], imports: ['Alert', 'Button'] },
  )
})

test('values inside the JSX are not restricted', () => {
  assert.deepEqual(
    errorsOf(
      `;<ul>{[1, 2].map((n) => <li key={n} data-x={n > 1 ? 'a' : null}>{n}</li>)}</ul>`,
    ),
    [],
  )
})

test('a syntax error fails', () => {
  assert.notEqual(errorsOf(`;<p>Unclosed`).length, 0)
})

test('no JSX expression, or more than one, fails', () => {
  assert.match(errorsOf(``)[0], /no JSX expression/u)
  assert.match(
    errorsOf(`import { Alert } from '@pathableai/react'`)[0],
    /no JSX expression/u,
  )
  assert.match(
    errorsOf(`;<p>a</p>\n;<p>b</p>`).join(),
    /more than one JSX expression/u,
  )
})

test('other statements, exports and declarations fail', () => {
  for (const source of [
    `const a = 1\n;<p>{a}</p>`,
    `export default <p>a</p>`,
    `export const a = <p>a</p>`,
    `;<p>a</p>\nconsole.log(1)`,
    `function A() {}\n;<A />`,
    `'use strict'\n;<p />`,
    `;(1 + 1)`,
  ]) {
    assert.notEqual(errorsOf(source).length, 0, source)
  }
})

test('a stray statement is named by its source, not its syntax kind', () => {
  assert.deepEqual(errorsOf(`const label = 'Save'\n;<p>{label}</p>`), [
    "has `const label = 'Save'` where only imports and one JSX expression are allowed",
  ])
  assert.match(errorsOf(`debugger\n;<p />`).join('\n'), /has `debugger`/u)
})

test('an import after the expression fails', () => {
  assert.match(
    errorsOf(`;<Alert />\nimport { Alert } from '@pathableai/react'`).join(),
    /imports come first/u,
  )
})

test('imports from another module fail', () => {
  assert.match(
    errorsOf(`import { x } from 'react'\n;<p />`).join(),
    /import only from "@pathableai\/react"/u,
  )
  assert.match(
    errorsOf(`import { x } from '@pathableai/react/dist'\n;<p />`).join(),
    /import only from/u,
  )
  assert.match(
    errorsOf(`import { x } from '@pathableai/styles'\n;<p />`).join(),
    /import only from/u,
  )
})

test('default, namespace, side-effect and type imports fail', () => {
  assert.match(
    errorsOf(`import Alert from '@pathableai/react'\n;<p />`).join(),
    /default import/u,
  )
  assert.match(
    errorsOf(`import * as R from '@pathableai/react'\n;<p />`).join(),
    /namespace import/u,
  )
  assert.match(
    errorsOf(`import '@pathableai/react'\n;<p />`).join(),
    /side-effect-only/u,
  )
  assert.match(
    errorsOf(`import type { Alert } from '@pathableai/react'\n;<p />`).join(),
    /import type/u,
  )
  assert.match(
    errorsOf(`import { type Alert } from '@pathableai/react'\n;<p />`).join(),
    /`type` specifier "Alert"/u,
  )
  assert.match(
    errorsOf(`import A, { Button } from '@pathableai/react'\n;<p />`).join(),
    /default import/u,
  )
})

test('import attributes fail', () => {
  assert.match(
    errorsOf(
      `import { Alert } from '@pathableai/react' with { type: 'json' }\n;<p />`,
    ).join(),
    /import attributes/u,
  )
})

test('TypeScript syntax the parser accepts in .jsx fails', () => {
  for (const source of [
    `;<p>{(x as string)}</p>`,
    `;<p>{(x satisfies string)}</p>`,
    `;<p>{x!}</p>`,
    `;<p>{(() => 1)<string>()}</p>`,
    `;<p onClick={(e: Event) => e}>a</p>`,
    `;<p>{((): string => 'a')()}</p>`,
    `;<Alert<string> />`,
  ]) {
    assert.notEqual(errorsOf(source).length, 0, source)
  }
  assert.match(errorsOf(`;<p>{x as string}</p>`).join(), /`as` expression/u)
  assert.match(
    errorsOf(`;<p>{x satisfies string}</p>`).join(),
    /`satisfies` expression/u,
  )
  assert.match(errorsOf(`;<p>{x!}</p>`).join(), /non-null assertion/u)
})

test('literals and keywords in expressions are not type syntax', () => {
  assert.deepEqual(
    errorsOf(
      `;<p a={null} b={true} c={undefined} d={void 0} e={'s'} f={typeof 1}>{this}</p>`,
    ),
    [],
  )
})

test('an example needs a matching HTML fixture', () => {
  const source = `;<p>a</p>`
  assert.deepEqual(
    checkReactExample(
      'thing',
      'default.jsx',
      source,
      ['default.html'],
      exportsOf,
    ),
    [],
  )
  assert.match(
    checkReactExample(
      'thing',
      'small.jsx',
      source,
      ['default.html'],
      exportsOf,
    ).join(),
    /thing\/small\.jsx: no matching small\.html fixture/u,
  )
})

test('an example file name that is not a state name fails', () => {
  assert.match(
    checkReactExample(
      'thing',
      'Default.jsx',
      ';<p />',
      ['Default.html'],
      exportsOf,
    )[0],
    /kebab-case state name/u,
  )
})

test('an import that is not a public export fails; an alias checks the original', () => {
  const html = ['default.html']
  const errors = checkReactExample(
    'thing',
    'default.jsx',
    `import { Alert, Secret } from '@pathableai/react'\n;<Alert><Secret /></Alert>`,
    html,
    exportsOf,
  )
  assert.deepEqual(errors, [
    'thing/default.jsx: "Secret" is not a public export of @pathableai/react',
  ])
  assert.deepEqual(
    checkReactExample(
      'thing',
      'default.jsx',
      `import { Alert as A } from '@pathableai/react'\n;<A />`,
      html,
      exportsOf,
    ),
    [],
  )
  assert.equal(
    checkReactExample(
      'thing',
      'default.jsx',
      `import { Missing as Alert } from '@pathableai/react'\n;<Alert />`,
      html,
      exportsOf,
    ).length,
    1,
  )
})

test('coverage: a folder with any example needs one for every fixture', () => {
  assert.deepEqual(checkReactCoverage('thing', ['a.html', 'b.html'], []), [])
  assert.deepEqual(
    checkReactCoverage('thing', ['a.html', 'b.html'], ['a.jsx', 'b.jsx']),
    [],
  )
  const errors = checkReactCoverage('thing', ['a.html', 'b.html'], ['a.jsx'])
  assert.equal(errors.length, 1)
  assert.match(errors[0], /thing\/b\.html: no b\.jsx React example/u)
})

test('the all-official-folders rule is switched off in the shipped check', () => {
  assert.equal(OFFICIAL_FOLDERS_NEED_EXAMPLES, false)
  assert.deepEqual(
    checkOfficialFolder(
      'button',
      { data: { kind: 'static' } },
      [],
      OFFICIAL_FOLDERS_NEED_EXAMPLES,
    ),
    [],
  )
})

test('the all-official-folders rule, turned on, fails a static folder without examples', () => {
  const page = (kind) => ({ data: { kind } })
  assert.match(
    checkOfficialFolder('button', page('static'), [], true)[0],
    /official component folder/u,
  )
  assert.deepEqual(
    checkOfficialFolder('button', page('static'), ['default.jsx'], true),
    [],
  )
  assert.deepEqual(
    checkOfficialFolder('utilities-margin', page('utility'), [], true),
    [],
  )
  assert.deepEqual(
    checkOfficialFolder('tokens-color', page('token'), [], true),
    [],
  )
  assert.deepEqual(checkOfficialFolder('nothing', undefined, [], true), [])
})

test('the public exports are the value exports of a types entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-exports-'))
  try {
    writeFileSync(
      join(dir, 'other.d.ts'),
      [
        'export declare const X: number',
        'export declare const Y: number',
        'export declare function Fn(): void',
        'export interface Props { a: string }',
        'export type Alias = string',
        '',
      ].join('\n'),
    )
    writeFileSync(
      join(dir, 'index.d.ts'),
      [
        'export declare function Alert(): null',
        'export declare const Button: () => null',
        "export { X, Fn } from './other'",
        "export { Y as Z } from './other'",
        'export interface AlertProps { a: string }',
        'export type Size = string',
        "export type { Props, Alias as Other } from './other'",
        '',
      ].join('\n'),
    )
    assert.deepEqual([...readPublicExports(join(dir, 'index.d.ts'))].sort(), [
      'Alert',
      'Button',
      'Fn',
      'X',
      'Z',
    ])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a missing types entry fails with a message naming the React build', () => {
  assert.throws(
    () => readPublicExports('/nonexistent/dist/index.d.ts'),
    /pnpm --filter @pathableai\/react build/u,
  )
})
