import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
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

test('the scope test fails for a synthetic target whose behaviour module is outside the strict scope', async () => {
  const synthetic = defineTarget({
    name: 'synthetic',
    examples: {},
    modules: ['packages/react/src/components/Button/Button.tsx'],
  })
  const outside = await modulesOutsideStrictScope(behaviourCode([synthetic]))
  assert.equal(outside.length, 1)
  assert.equal(outside[0].module, synthetic.modules?.[0])
  assert.match(outside[0].missing.join('\n'), /not a root file/)
  assert.match(outside[0].missing.join('\n'), /lint rules off/)
})

const root = fileURLToPath(new URL('../..', import.meta.url))

test('a module listed in a tsconfig without the flags, and not linted against it, is reported', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'strict-scope-'))
  const module = 'packages/react/src/components/Accordion/Accordion.tsx'
  try {
    const path = join(dir, 'tsconfig.json')
    writeFileSync(
      path,
      JSON.stringify({
        extends: join(root, 'packages/react/tsconfig.json'),
        compilerOptions: { noEmit: true },
        include: [],
        files: [join(root, module)],
      }),
    )
    const outside = await modulesOutsideStrictScope([module], undefined, {
      tsconfig: path,
    })
    assert.equal(outside.length, 1)
    const text = outside[0].missing.join('\n')
    assert.match(text, /compiler flag noUncheckedIndexedAccess/)
    assert.match(text, /parser project is not the strict tsconfig/)
    assert.doesNotMatch(text, /not a root file/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
