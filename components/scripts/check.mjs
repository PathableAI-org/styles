/**
 * Checks every component page against the rules that need only the pages:
 * `pageProblems` and `linkProblems` from index.mjs (README.md, "Checking pages"). It reads no
 * stylesheet, fixture or build output, so it runs on a fresh checkout.
 *
 *   pnpm --filter @pathableai/component-pages check
 */

import {
  behaviourFileProblems,
  linkProblems,
  pageProblems,
  pagesDir,
  readPages,
} from '../index.mjs'

const pages = readPages()
const problems = [
  ...pageProblems(pages),
  ...behaviourFileProblems(pages, pagesDir),
  ...(await linkProblems(pages)),
]

for (const { file, message } of problems) console.error(`${file}: ${message}`)
console.log(
  `[component-pages] ${pages.length} page(s) checked, ${problems.length} problem(s)`,
)
if (problems.length > 0) process.exitCode = 1
