/**
 * Shared helpers for the scripts that check the packed @pathableai packages:
 * pack a workspace package into a folder, and unpack the tarball again without
 * relying on a system `tar`. A Promise adapter over the `PackedPackage`
 * service, for callers that are not Effect programs.
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { PackedPackage } from '@pathableai/tooling/packed-package'
import { Effect } from 'effect'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Runs one use of the service; rejects with its tagged error. */
const run = <A, E>(
  use: (service: PackedPackage['Service']) => Effect.Effect<A, E>,
) =>
  Effect.runPromise(
    PackedPackage.use(use).pipe(Effect.provide(PackedPackage.layer)),
  )

/**
 * Runs `pnpm pack` for a workspace package and returns the path of its one
 * tarball in the destination folder. `cwd` is the checkout to pack from.
 */
export async function packPackage(
  packageName: string,
  destination: string,
  cwd: string = repoRoot,
): Promise<string> {
  return run((service) => service.pack(cwd, packageName, destination))
}

/** Unpacks a tarball into the destination and returns `<destination>/package`. */
export async function extractTarball(
  tarball: string,
  destination: string,
): Promise<string> {
  return run((service) => service.extract(tarball, destination))
}
