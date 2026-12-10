/**
 * Temporary check for the milestone "Component pages as their own workspace":
 * a change in that milestone moves files and rewires readers, and must not
 * change a single shipped character. This script builds and packs
 * `@pathableai/styles` and `@pathableai/react` and generates the Storybook
 * documentation at a base ref and at the working tree, then compares what
 * ships: every `.css` file, the installed component pages with their index and
 * entry point, the React guidance and the generated Storybook documentation.
 * Whitespace outside fenced code in Markdown and MDX may differ; everything
 * else must be identical. This check is removed when that milestone closes.
 *
 *   node scripts/check-same-text.mjs --base <ref>
 */
import { execFileSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

import { extractTarball, packPackage } from './packed-packages.mjs'

const repoRoot = resolve(import.meta.dirname, '..')
const PACKAGES = ['@pathableai/styles', '@pathableai/react']

/**
 * Markdown or MDX with whitespace outside fenced code blocks normalised:
 * trailing whitespace removed, runs of whitespace collapsed to one space and
 * blank lines dropped. Fenced code is kept as it is.
 */
export function normaliseText(text) {
  const out = []
  let fence = null
  for (const line of text.replace(/\r\n?/gu, '\n').split('\n')) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/u)?.[1]
    if (fence === null) {
      if (marker) {
        fence = marker
        out.push(line)
      } else {
        const collapsed = line.replace(/\s+/gu, ' ').trim()
        if (collapsed !== '') out.push(collapsed)
      }
    } else {
      out.push(line)
      if (
        marker &&
        marker[0] === fence[0] &&
        marker.length >= fence.length &&
        line.trim() === marker
      ) {
        fence = null
      }
    }
  }
  return out.join('\n')
}

/** Whether a file is compared with its whitespace outside code normalised. */
const isProse = (path) => /\.(?:md|mdx)$/u.test(path)

/**
 * Compares two maps of path to content (strings or Buffers). Returns one
 * `{ path, problem }` per difference: a file on one side only, or content that
 * differs after normalising prose.
 */
export function compareFiles(base, head) {
  const differences = []
  for (const path of [...new Set([...base.keys(), ...head.keys()])].sort()) {
    if (!base.has(path)) {
      differences.push({ path, problem: 'only in head' })
    } else if (!head.has(path)) {
      differences.push({ path, problem: 'only in base' })
    } else {
      const [a, b] = [base.get(path), head.get(path)]
      const [left, right] = isProse(path)
        ? [normaliseText(a.toString()), normaliseText(b.toString())]
        : [Buffer.from(a), Buffer.from(b)]
      if (!Buffer.from(left).equals(Buffer.from(right))) {
        const lines = [
          left.toString().split('\n'),
          right.toString().split('\n'),
        ]
        const at = lines[0].findIndex((line, index) => line !== lines[1][index])
        const line = at === -1 ? Math.min(...lines.map((l) => l.length)) : at
        differences.push({
          path,
          problem: `differs at line ${line + 1}: base ${JSON.stringify(lines[0][line] ?? null)}, head ${JSON.stringify(lines[1][line] ?? null)}`,
        })
      }
    }
  }
  return differences
}

async function walk(dir, prefix = '') {
  const files = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(path, `${prefix}${entry.name}/`)))
    } else files.push([`${prefix}${entry.name}`, path])
  }
  return files
}

/** Builds, packs and generates in a checkout; returns the compared files. */
async function collect(tree, label, work) {
  const run = (command, args) =>
    execFileSync(command, args, {
      cwd: tree,
      stdio: 'pipe',
      maxBuffer: 1 << 28,
    })
  for (const name of PACKAGES) run('pnpm', ['--filter', name, 'build'])
  run('node', ['scripts/component-docs/cli.mjs', 'storybook'])
  const files = new Map()
  const add = async (prefix, dir, keep) => {
    for (const [path, full] of await walk(dir)) {
      if (keep(path)) files.set(`${prefix}/${path}`, await readFile(full))
    }
  }
  for (const name of PACKAGES) {
    const packed = join(work, label, name.split('/')[1])
    await mkdir(packed, { recursive: true })
    const tarball = await packPackage(name, packed, tree)
    const extracted = await extractTarball(tarball, join(packed, 'x'))
    const short = name.split('/')[1]
    await add(short, extracted, (path) =>
      short === 'styles'
        ? path.endsWith('.css') || /^components\/[^/]+\.md$/u.test(path)
        : path.endsWith('.css') || path.startsWith('agent-guidance/'),
    )
  }
  await add('storybook', join(tree, 'apps/storybook/generated'), () => true)
  return files
}

async function main(argv) {
  const at = argv.indexOf('--base')
  const base = at === -1 ? undefined : argv[at + 1]
  if (!base) throw new Error('usage: check-same-text.mjs --base <ref>')
  const work = await mkdtemp(join(tmpdir(), 'same-text-'))
  const tree = join(work, 'base-tree')
  // git lists the worktree by its real path (a temp folder can be a symlink).
  const realTree = () => (existsSync(tree) ? realpathSync(tree) : tree)
  try {
    execFileSync('git', ['worktree', 'add', '--detach', tree, base], {
      cwd: repoRoot,
      stdio: 'pipe',
    })
    execFileSync('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], {
      cwd: tree,
      stdio: 'pipe',
    })
    const baseFiles = await collect(tree, 'base', work)
    const headFiles = await collect(repoRoot, 'head', work)
    const differences = compareFiles(baseFiles, headFiles)
    for (const { path, problem } of differences) {
      console.error(`${relative(repoRoot, join(repoRoot, path))}: ${problem}`)
    }
    if (differences.length > 0) {
      console.error(`${differences.length} file(s) differ from ${base}.`)
      process.exitCode = 1
    } else {
      console.log(`Same text as ${base}: ${headFiles.size} files compared.`)
    }
  } finally {
    const registered = execFileSync(
      'git',
      ['worktree', 'list', '--porcelain'],
      {
        cwd: repoRoot,
        encoding: 'utf8',
      },
    )
      .split('\n')
      .some((line) => line === `worktree ${realTree()}`)
    if (registered) {
      execFileSync('git', ['worktree', 'remove', '--force', tree], {
        cwd: repoRoot,
        stdio: 'pipe',
      })
    }
    await rm(work, { recursive: true, force: true })
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
