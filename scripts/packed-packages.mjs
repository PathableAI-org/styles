/**
 * Shared helpers for the scripts that check the packed @pathableai packages:
 * pack a workspace package into a folder, and unpack the tarball again without
 * relying on a system `tar`.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Runs `pnpm pack` for a workspace package and returns the path of its one
 * tarball in the destination folder. `cwd` is the checkout to pack from.
 */
export async function packPackage(packageName, destination, cwd = repoRoot) {
  execFileSync(
    'pnpm',
    ['--filter', packageName, 'pack', '--pack-destination', destination],
    { cwd, encoding: 'utf8', stdio: 'pipe' },
  )
  const slug = packageName.replace('@', '').replace('/', '-')
  const matches = (await readdir(destination)).filter(
    (name) => name.startsWith(`${slug}-`) && name.endsWith('.tgz'),
  )
  assert.equal(
    matches.length,
    1,
    `Expected one ${packageName} tarball, found: ${matches.join(', ')}`,
  )
  return join(destination, matches[0])
}

/** Unpacks a tarball into the destination and returns `<destination>/package`. */
export async function extractTarball(tarball, destination) {
  await mkdir(destination, { recursive: true })
  const archive = gunzipSync(await readFile(tarball))
  for (let offset = 0; offset + 512 <= archive.length;) {
    const header = archive.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break

    const readField = (start, end) =>
      header.subarray(start, end).toString('utf8').split('\0', 1)[0].trim()
    const name = readField(0, 100)
    const prefix = readField(345, 500)
    const archivePath = prefix ? `${prefix}/${name}` : name
    const size = Number.parseInt(readField(124, 136) || '0', 8)
    const type = String.fromCharCode(header[156] || 48)
    assert.ok(
      !archivePath.startsWith('/') && !archivePath.split('/').includes('..'),
      `Unsafe path in package archive: ${archivePath}`,
    )

    const outputPath = join(destination, ...archivePath.split('/'))
    if (type === '5') {
      await mkdir(outputPath, { recursive: true })
    } else if (type === '0') {
      await mkdir(dirname(outputPath), { recursive: true })
      await writeFile(
        outputPath,
        archive.subarray(offset + 512, offset + 512 + size),
      )
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return join(destination, 'package')
}
