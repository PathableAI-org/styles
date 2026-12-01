import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { extractTarball, packPackage } from '../../scripts/packed-packages.mjs'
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

async function plantCardImport(root, file, importer) {
  await mkdir(join(root, 'dist/components'), { recursive: true })
  await writeFile(
    join(root, file),
    "import '@pathableai/styles/css/card.css'\nexport function planted() {}\n",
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
        mentions(failures, `${bundler} text-input: card.css ships`),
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
        './dist/index.js',
      ]
    })
    const failures = await checkTarballs({
      reactTarball: planted,
      stylesTarball,
    })
    for (const bundler of ['vite', 'webpack']) {
      assert.ok(
        mentions(failures, `${bundler} text-input: card.css ships`),
        failures.join('\n'),
      )
    }
  })

  it('fails when the styles manifest sets sideEffects to false', async () => {
    const planted = await mutate(stylesTarball, (_root, manifest) => {
      manifest.sideEffects = false
    })
    const failures = await checkTarballs({
      reactTarball,
      stylesTarball: planted,
    })
    assert.ok(
      mentions(failures, 'webpack text-input: input.css is missing'),
      failures.join('\n'),
    )
  })
})
