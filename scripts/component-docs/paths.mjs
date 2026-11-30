/** Repository paths the component docs read from and write to. */

import { join, resolve } from 'node:path'

export const repoRoot = resolve(import.meta.dirname, '../..')
export const fixturesDir = join(repoRoot, 'fixtures')
