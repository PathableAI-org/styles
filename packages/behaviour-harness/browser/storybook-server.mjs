/**
 * Serves the built Storybook (`pnpm --filter @pathable/storybook build`) over
 * HTTP for the React targets. The server starts on the first render, listens
 * on a free local port and never keeps the process alive. An unpublished build
 * output is not a workspace interface (README.md#workspaces), so this reads
 * the folder the build writes, not any code of the Storybook app.
 */

import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import handler from 'serve-handler'

const BUILD = 'pnpm --filter @pathable/storybook build'
const ROOT = fileURLToPath(
  new URL('../../../apps/storybook/storybook-static', import.meta.url),
)

/** @type {Promise<string> | undefined} */
let started

/**
 * The base URL of the served Storybook, starting the server on first use.
 * Throws, naming the build command, when the build is missing.
 */
export function storybookUrl() {
  if (!existsSync(join(ROOT, 'iframe.html'))) {
    throw new Error(
      `the React targets need the built Storybook at ${ROOT}; run ${BUILD} first`,
    )
  }
  started ??= new Promise((resolve, reject) => {
    const server = createServer((request, response) =>
      handler(request, response, { public: ROOT, cleanUrls: false }),
    )
    server.unref()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      resolve(`http://127.0.0.1:${server.address().port}`)
    })
  })
  return started
}
