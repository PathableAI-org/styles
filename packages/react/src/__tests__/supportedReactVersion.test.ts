import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(__dirname, '../..')
const readme = readFileSync(resolve(packageRoot, 'README.md'), 'utf8')
const manifest = JSON.parse(
  readFileSync(resolve(packageRoot, 'package.json'), 'utf8'),
) as { peerDependencies: Record<string, string> }

const statement =
  /React (\d+), tested against the single version in the repository's lockfile/

describe('supported React version', () => {
  it('states the supported version in the README', () => {
    expect(readme).toMatch(statement)
  })

  it('matches the react and react-dom peer ranges', () => {
    const major = statement.exec(readme)?.[1]
    expect(major).toBeDefined()
    expect(manifest.peerDependencies.react).toBe(`^${major}.0.0`)
    expect(manifest.peerDependencies['react-dom']).toBe(`^${major}.0.0`)
  })

  it('lists the peer dependencies in the README with the package.json ranges', () => {
    const section =
      /^## Peer Dependencies\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readme)?.[1]
    expect(section).toBeDefined()
    for (const name of ['react', 'react-dom']) {
      expect(section).toContain(
        `- \`${name}\` ${manifest.peerDependencies[name]}\n`,
      )
    }
  })

  it('does not mention React 18', () => {
    expect(readme).not.toMatch(/React 18/i)
    expect(readme).not.toContain('^18')
  })
})
