import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { extractTarball, packPackage } from '@pathable/root/packed-packages'
import { checkTarballs } from './smoke.mjs'

let work
let reactTarball
let stylesTarball
let counter = 0

before(async () => {
  work = await mkdtemp(join(tmpdir(), 'bundler-smoke-test-'))
  reactTarball = await packPackage('@pathableai/react', work)
  stylesTarball = await packPackage('@pathableai/styles', work)
})

after(async () => {
  await rm(work, { recursive: true, force: true })
})

/** Unpacks a tarball, lets `change` edit it, and packs it again. */
async function mutate(tarball, change) {
  counter += 1
  const folder = join(work, `mutation-${counter}`)
  const root = await extractTarball(tarball, folder)
  const manifestPath = join(root, 'package.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  await change(root, manifest)
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  const output = join(work, `mutated-${counter}.tgz`)
  execFileSync('tar', ['-czf', output, '-C', folder, 'package'])
  return output
}

/**
 * Plants a module that imports `specifier` as a stylesheet, reached from the
 * React entry through `importer`. By default it imports a second copy of
 * card.css from the React package itself, which no bundler merges with the
 * styles file, so it ships twice unless the module is pruned.
 */
async function plantCardImport(root, file, importer, specifier) {
  await mkdir(join(root, 'dist/components'), { recursive: true })
  let imported = specifier
  if (!imported) {
    const styles = await extractTarball(
      stylesTarball,
      join(work, `styles-${(counter += 1)}`),
    )
    await writeFile(
      join(root, dirname(file), 'planted.css'),
      await readFile(join(styles, 'dist/css/card.css'), 'utf8'),
    )
    imported = './planted.css'
  }
  await writeFile(
    join(root, file),
    `import '${imported}'\nexport function planted() {}\n`,
  )
  const indexPath = join(root, 'dist/index.js')
  const index = await readFile(indexPath, 'utf8')
  await writeFile(indexPath, `${importer}\n${index}`)
}

function mentions(failures, text) {
  return failures.some((failure) => failure.includes(text))
}

describe('bundler smoke check', () => {
  it('passes for the packed packages', async () => {
    assert.deepEqual(await checkTarballs({ reactTarball, stylesTarball }), [])
  })

  it('passes when a planted unused export is pruned (control)', async () => {
    const planted = await mutate(reactTarball, (root) =>
      plantCardImport(
        root,
        'dist/components/Planted.js',
        "export { planted } from './components/Planted.js'",
      ),
    )
    assert.deepEqual(
      await checkTarballs({ reactTarball: planted, stylesTarball }),
      [],
    )
  })

  it('fails when the React manifest drops sideEffects', async () => {
    const planted = await mutate(reactTarball, async (root, manifest) => {
      await plantCardImport(
        root,
        'dist/components/Planted.js',
        "export { planted } from './components/Planted.js'",
      )
      delete manifest.sideEffects
    })
    const failures = await checkTarballs({
      reactTarball: planted,
      stylesTarball,
    })
    for (const bundler of ['vite', 'webpack']) {
      assert.ok(
        mentions(
          failures,
          `${bundler} text-input: card.css ships more than once`,
        ),
        failures.join('\n'),
      )
    }
  })

  it('fails when a declared side-effect module imports component CSS', async () => {
    const planted = await mutate(reactTarball, async (root, manifest) => {
      await plantCardImport(root, 'dist/planted.js', "import './planted.js'")
      manifest.sideEffects = [
        './styles.css',
        './dist/planted.js',
        './dist/planted.css',
        './dist/index.js',
      ]
    })
    const failures = await checkTarballs({
      reactTarball: planted,
      stylesTarball,
    })
    for (const bundler of ['vite', 'webpack']) {
      assert.ok(
        mentions(
          failures,
          `${bundler} text-input: card.css ships more than once`,
        ),
        failures.join('\n'),
      )
    }
  })

  // Vite inlines the root stylesheet's imports and so ships the module's own
  // import as a second copy. webpack merges the two into the root's copy, in
  // place, so its output stays right.
  it('fails when a component module imports styles component CSS', async () => {
    const planted = await mutate(reactTarball, async (root, manifest) => {
      await plantCardImport(
        root,
        'dist/planted.js',
        "import './planted.js'",
        '@pathableai/styles/css/card.css',
      )
      manifest.sideEffects.push('./dist/planted.js', './dist/index.js')
    })
    const failures = await checkTarballs({
      reactTarball: planted,
      stylesTarball,
    })
    assert.ok(
      mentions(failures, 'vite text-input: card.css ships more than once'),
      failures.join('\n'),
    )
  })

  it('fails when the root stylesheet is out of manifest order', async () => {
    const planted = await mutate(reactTarball, async (root) => {
      const path = join(root, 'styles.css')
      const css = await readFile(path, 'utf8')
      const moved = "@import '@pathableai/styles/css/card.css';\n"
      assert.ok(css.includes(moved))
      await writeFile(path, `${css.replace(moved, '')}${moved}`)
    })
    const failures = await checkTarballs({
      reactTarball: planted,
      stylesTarball,
    })
    for (const bundler of ['vite', 'webpack']) {
      assert.ok(
        failures.some(
          (failure) =>
            failure.startsWith(`${bundler} text-input: `) &&
            failure.includes('does not follow'),
        ),
        failures.join('\n'),
      )
    }
  })

  // Component CSS comes through the root stylesheet's @import, which the styles
  // package's `sideEffects` field does not prune.
  it('passes when the styles manifest sets sideEffects to false', async () => {
    const planted = await mutate(stylesTarball, (_root, manifest) => {
      manifest.sideEffects = false
    })
    assert.deepEqual(
      await checkTarballs({ reactTarball, stylesTarball: planted }),
      [],
    )
  })
})
