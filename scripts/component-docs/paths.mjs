/** Repository paths the component docs read from and write to. */

import { resolve } from 'node:path'

export { packageRoot as fixturesDir } from '@pathableai/fixtures/harness/folders'

export const repoRoot = resolve(import.meta.dirname, '../..')
