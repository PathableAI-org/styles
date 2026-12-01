import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packPackage } from '../../../scripts/packed-packages.mjs'
import { checkTarballs } from '../smoke.mjs'

const work = await mkdtemp(join(tmpdir(), 'bundler-smoke-pack-'))
let failures
try {
  const reactTarball = await packPackage('@pathableai/react', work)
  const stylesTarball = await packPackage('@pathableai/styles', work)
  failures = await checkTarballs({ reactTarball, stylesTarball })
} finally {
  await rm(work, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`Bundler smoke check failed (${failures.length}):`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exitCode = 1
} else {
  console.log('Bundler smoke check passed for Vite and webpack.')
}
