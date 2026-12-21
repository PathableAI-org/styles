/**
 * Pre-hydration parity: the markup a server sends before an example's client
 * part hydrates is structurally equivalent to its static HTML fixture.
 *
 *   node harness/react-parity.mjs --pre-hydration [folder …]
 *
 * Each example is rendered as a React Server Component with React's Flight
 * renderer exactly as the server-safe check does (checkReactServer, which
 * turns the allowed client modules into client references). Here, in a normal
 * (non react-server) Node context, the Flight output is decoded with
 * `react-server-dom-parcel`'s Node client, each client reference resolving to
 * the real built module, and rendered to static HTML with `react-dom/server`.
 * Nothing hydrates and no effect runs. That HTML is compared with the fixture
 * (compare.mjs). A Flight render error is a failure of the mode.
 */

import { Buffer } from 'node:buffer'
import { pathToFileURL } from 'node:url'

import { readFixtures } from '@pathableai/fixtures'
import { registerCssHooks } from '@pathableai/component-docs/css-imports'
import { render } from '@pathableai/component-docs/react-render'
import { createFromReadableStream } from 'react-server-dom-parcel/client.node'

import { compareToFixture } from './compare.mjs'
import { checkReactServer } from './react-server.mjs'

/** Makes each client module resolvable by the id (file URL) its references use. */
async function installClientModules(files) {
  registerCssHooks()
  const loaded = new Map()
  for (const file of files) {
    const url = pathToFileURL(file).href
    loaded.set(url, await import(url))
  }
  const parcelRequire = (id) => {
    const found = loaded.get(id)
    if (!found) throw new Error(`client module not loaded: ${id}`)
    return found
  }
  parcelRequire.meta = { publicUrl: '/' }
  globalThis.parcelRequire = parcelRequire
}

/** The pre-hydration HTML of one example's Flight output. */
export async function renderFlightToHtml(flight) {
  // Bytes, as sent: a long text row is length-prefixed in bytes. The reader
  // path reports a decode error as a rejection of the root promise.
  const stream = ReadableStream.from([Buffer.from(flight, 'utf8')])
  return render(await createFromReadableStream(stream))
}

/**
 * Checks the pre-hydration markup of the React examples of the folders.
 * Options as for checkReactServer (`root`, `moduleDir`, `packageBuilt`,
 * `allowedClientModules`). Returns `{ checked, errors }`.
 */
export async function checkPreHydrationParity(folders, options = {}) {
  const outputs = {}
  const clientModuleFiles = []
  const { checked, errors } = await checkReactServer(folders, {
    ...options,
    checkClientModuleSet: false,
    scan: false,
    outputs,
    clientModuleFiles,
  })
  const fixtures = new Map(
    readFixtures(options.root, { folders }).flatMap(
      ({ folder, fixtures: found }) =>
        [...found].map(([state, { source }]) => [
          `${folder}/${state}.jsx`,
          source,
        ]),
    ),
  )
  const failures = [...errors]
  const wanted = Object.entries(outputs).filter(([where]) => {
    return !errors.some((error) => error.startsWith(`${where}:`))
  })
  if (wanted.length > 0) await installClientModules(clientModuleFiles)
  for (const [where, flight] of wanted) {
    try {
      compareToFixture(await renderFlightToHtml(flight), fixtures.get(where))
    } catch (error) {
      failures.push(`${where} (pre-hydration): ${error.message}`)
    }
  }
  return { checked, errors: failures }
}
