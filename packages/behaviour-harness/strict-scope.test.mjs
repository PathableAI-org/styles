import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  modulesOutsideStrictScope,
  typecheckRunsStrict,
} from './strict-scope.mjs'
import { behaviourCode, defineTarget } from './target.mjs'
import { targets } from './targets.mjs'

test("every declared target's behaviour modules are inside the strict scope", async () => {
  const modules = behaviourCode(targets)
  assert.ok(modules.length > 0)
  assert.deepEqual(await modulesOutsideStrictScope(modules), [])
  assert.ok(typecheckRunsStrict())
})

test('every non-test source file of @pathableai/react is inside the strict scope', async () => {
  const root = fileURLToPath(new URL('../..', import.meta.url))
  const source = 'packages/react/src'
  const modules = readdirSync(join(root, source), {
    recursive: true,
    encoding: 'utf8',
  })
    .map((file) => file.split(sep))
    .filter((parts) => !parts.includes('__tests__'))
    .map((parts) => [source, ...parts].join('/'))
    .filter((file) => /\.tsx?$/.test(file))
  assert.ok(modules.length > 0)
  assert.deepEqual(await modulesOutsideStrictScope(modules), [])
})

test('the scope test fails for a synthetic target whose behaviour module is outside the strict scope', async () => {
  const synthetic = defineTarget({
    name: 'synthetic',
    package: '@pathableai/react',
    examples: {},
    // A path no declared target names, so the test does not depend on
    // which real modules are in the scope.
    modules: ['packages/react/src/components/Synthetic/Synthetic.tsx'],
  })
  const outside = await modulesOutsideStrictScope(behaviourCode([synthetic]))
  assert.equal(outside.length, 1)
  assert.equal(outside[0].module, synthetic.modules?.[0])
  assert.match(outside[0].missing.join('\n'), /not a root file/)
  assert.match(outside[0].missing.join('\n'), /lint rules off/)
})
