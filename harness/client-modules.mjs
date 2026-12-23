import { targets } from '@pathableai/behaviour-harness/targets'
import { REACT_PACKAGE } from '@pathableai/fixtures'

const SOURCE_MODULE = /^packages\/react\/src\/(.+)\.tsx?$/u

/** The built module of a React source module, relative to the package root. */
function builtModule(path) {
  const match = SOURCE_MODULE.exec(path)
  if (!match) {
    throw new Error(
      `a client module of a ${REACT_PACKAGE} target must be under packages/react/src/: ${path}`,
    )
  }
  return `dist/${match[1]}.js`
}

/**
 * The built modules of `@pathableai/react`, relative to its package root, that
 * may hold client code: those of the client modules its conformance targets
 * declare (packages/behaviour-harness/targets/). The exceptions to the
 * server-safe rule. The server-safe check holds the built package to this
 * list, and the guidance check holds the packed tarball to it.
 */
export const ALLOWED_CLIENT_MODULES = [
  ...new Set(
    targets
      .filter((target) => target.package === REACT_PACKAGE)
      .flatMap((target) => target.clientModules ?? []),
  ),
]
  .sort()
  .map(builtModule)
