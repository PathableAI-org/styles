/**
 * Child of react-server.mjs: renders compiled React examples as React Server
 * Components.
 *
 *   node --conditions=react-server react-server-render.mjs <result-file>
 *
 * Reads `{ modules: [{ where, path, imports }], packageRoot, clientModules:
 * [{ path, exports }] }` as JSON on stdin, where `imports` are the public names
 * the example imports from the package and `clientModules` are the built
 * modules allowed to hold client code, and writes `{ errors: [string],
 * outputs: { <where>: string } }` as JSON to `<result-file>`, leaving stdout and
 * stderr to the components' own output. Each example's default
 * export is rendered with React's Flight renderer; every `onError` error, and
 * every module that cannot load, becomes `<where>: <Component>: <cause>`, and
 * the rendered Flight output of each example is kept in `outputs`. A client
 * module is not loaded: each of its exports is a client reference, as a
 * bundler makes it for a server render, so what is passed to it as children
 * is rendered on the server.
 * It must not import anything that imports `react-dom/server`.
 */

import { writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { relative, sep } from 'node:path'
import process from 'node:process'
import { Writable } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { captureOwnerStack } from 'react'
import { renderToPipeableStream } from 'react-server-dom-parcel/server'

import { registerCssHooks } from '@pathableai/component-docs/css-imports'

const UNKNOWN = 'unknown component'

function firstLine(text) {
  return String(text).split('\n')[0]
}

/** The first `at Name (` frame of a stack, or undefined. */
function topFrameName(stack) {
  return /^\s*at (?:async )?([\w$]+) \(/mu.exec(stack ?? '')?.[1]
}

function detectedName(error) {
  let owner
  try {
    owner = captureOwnerStack()
  } catch {
    owner = undefined
  }
  return topFrameName(owner) ?? topFrameName(error?.stack)
}

/**
 * The public component name: the built package may minify local names, so a
 * detected name that is not an imported one yields to the imported names.
 */
function componentName(error, imports) {
  const detected = detectedName(error)
  if (detected && imports.includes(detected)) return detected
  if (imports.length === 1) return imports[0]
  if (imports.length === 0) return detected ?? 'the example'
  return `${imports.join(' or ')} (${detected ?? UNKNOWN})`
}

function relativeToPackage(file, packageRoot) {
  const path = relative(packageRoot, file)
  return path.startsWith('..') ? file : path.split(sep).join('/')
}

function loadFailure(where, imports, error, packageRoot) {
  const url = /file:\/\/\/[^\s:)]+/u.exec(error?.stack ?? '')?.[0]
  const module = url
    ? relativeToPackage(fileURLToPath(url), packageRoot)
    : 'unknown module'
  return `${where}: ${imports.length > 0 ? imports.join(', ') : 'the example'}: cannot load under the react-server condition: ${module}: ${firstLine(error?.message ?? error)}`
}

/** Replaces each allowed client module by client references to its exports. */
function registerClientReferenceHooks(clientModules) {
  const byUrl = new Map(
    clientModules.map(({ path, exports }) => [
      pathToFileURL(path).href,
      exports,
    ]),
  )
  if (byUrl.size === 0) return
  // The package's own resolution does not reach a module in the built package.
  const serverEntry = import.meta.resolve('react-server-dom-parcel/server')
  registerHooks({
    load(url, context, nextLoad) {
      const names = byUrl.get(url)
      if (!names) return nextLoad(url, context)
      return {
        format: 'module',
        shortCircuit: true,
        source: [
          `import { createClientReference } from ${JSON.stringify(serverEntry)}`,
          ...names.map(
            (name) =>
              `export const ${name} = createClientReference(${JSON.stringify(url)}, ${JSON.stringify(name)}, [])`,
          ),
        ].join('\n'),
      }
    },
  })
}

function renderToErrors(where, imports, element) {
  const errors = []
  let output = ''
  return new Promise((resolve) => {
    const sink = new Writable({
      write(chunk, encoding, callback) {
        output += chunk.toString('utf8')
        callback()
      },
    })
    sink.on('finish', () => resolve({ errors, output }))
    try {
      const stream = renderToPipeableStream(element, {
        onError(error) {
          errors.push(
            `${where}: ${componentName(error, imports)}: ${firstLine(error?.message ?? error)}`,
          )
        },
      })
      stream.pipe(sink)
    } catch (error) {
      errors.push(`${where}: ${UNKNOWN}: ${firstLine(error.message)}`)
      resolve({ errors, output })
    }
  })
}

async function readStdin() {
  let text = ''
  for await (const chunk of process.stdin) text += chunk
  return JSON.parse(text)
}

async function main() {
  const { modules, packageRoot, clientModules = [] } = await readStdin()
  registerCssHooks()
  registerClientReferenceHooks(clientModules)
  const errors = []
  const outputs = {}
  for (const { where, path, imports } of modules) {
    let element
    try {
      element = (await import(pathToFileURL(path).href)).default
    } catch (error) {
      errors.push(loadFailure(where, imports, error, packageRoot))
      continue
    }
    const rendered = await renderToErrors(where, imports, element)
    errors.push(...rendered.errors)
    outputs[where] = rendered.output
  }
  writeFileSync(process.argv[2], JSON.stringify({ errors, outputs }))
}

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error}\n`)
  process.exitCode = 1
})
