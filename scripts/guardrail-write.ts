/**
 * Decisions for the Claude Code hooks that catch shell commands writing to guardrail files
 * (docs/engineering/git-workflow.md#guardrail-changes). The permission rules in `.claude/settings.json` ask a person
 * before the file-editing tools change those files, but a shell command (a redirection, `sed -i`, `cp`, an inline
 * Python or Node script, `git checkout <ref> -- <path>`) would change them without asking.
 *
 * Two checks close that gap. Before a Bash command runs, `preToolUse` reads the command and asks a person when it
 * names a guardrail path together with a write-like operation, or runs inline interpreter code that names one and
 * calls something write-like. That is a tripwire, not a sandbox: an obfuscated command can evade it. So `preToolUse`
 * also records the content of every changed guardrail file, and after the command, whether it succeeded or failed,
 * `postToolUse` compares that record with the working tree and the commits the command made, and tells the agent to
 * stop and ask the person when the command changed a guardrail file it was not asked about. Changes made before the
 * command, by the file-editing tools, a person or a background command, are in the record and are not reported;
 * changes another process makes while the command runs are reported as the command's.
 *
 * The guardrail paths are `guardrailPaths` in scripts/guardrail-paths.ts, the one shared list.
 */
import { createHash } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { HookStreams } from '@pathableai/tooling/claude-code-hook'
import { Git } from '@pathableai/tooling/git'
// Sub-path imports: a hook starts on every Bash call, and loading the `effect` barrel adds to that start-up time.
import * as Cause from 'effect/Cause'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as Schema from 'effect/Schema'

import { guardrailPaths, matchesPattern } from './guardrail-paths.ts'

// `hookOutput` below stands in for `toHookOutput`, which adds a newline to a block reason; this hook's stderr has none.
/** What the check decides about a tool call. */
export type Decision =
  | { readonly kind: 'allow' }
  | { readonly kind: 'ask'; readonly reason: string }
  | { readonly kind: 'block'; readonly reason: string }

interface Token {
  readonly kind: 'word' | 'op'
  /** A word with its quotes removed, or an operator. */
  readonly text: string
  /** A heredoc operator's body. */
  body?: string
}

interface Segment {
  /** The command word and its arguments, without redirections. */
  readonly words: Array<string>
  /** The targets of output redirections. */
  readonly redirects: Array<string>
  /** The bodies of heredocs the command reads. */
  readonly heredocs: Array<string>
  /** The here-strings the command reads. */
  readonly herestrings: Array<string>
}

/** Content hashes by repository-relative path. */
type Files = Record<string, string>

/** Every content hash seen for each repository-relative path. */
type Contents = Record<string, ReadonlyArray<string>>

/** What `preToolUse` saves about the working tree for `postToolUse`. */
interface GuardrailRecord {
  readonly askedPaths?: ReadonlyArray<string>
  readonly before: Files
  readonly head: string | null
  readonly loose?: Files
  readonly sides?: ReadonlyArray<string>
  readonly stash?: string | null
  readonly tips?: ReadonlyArray<string>
  readonly time: number
}

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null
    ? (Reflect.get(value, key) as unknown)
    : undefined

// Paths

/** Whether a repository-relative path is a guardrail file, or a directory that guardrail patterns cover whole. */
export const isGuardrailPath = (path: string): boolean =>
  guardrailPaths.some(
    (pattern) =>
      matchesPattern(path, pattern) || matchesPattern(`${path}/`, pattern),
  )

/**
 * Whether a repository-relative directory holds guardrail paths: the repository root (`''`), or a parent of a
 * guardrail path written without a leading wildcard, such as `scripts` for `scripts/claude/`.
 */
export const holdsGuardrails = (path: string): boolean =>
  path === '' ||
  guardrailPaths.some(
    (pattern) => !pattern.startsWith('**/') && pattern.startsWith(`${path}/`),
  )

/** The repository-relative path a word names (`''` for the root), or undefined when it names nothing inside it. */
const repositoryPath = (word: string, cwd: string, root: string) => {
  if (word === '' || word.startsWith('~') || word.startsWith('-'))
    return undefined
  const path = relative(root, isAbsolute(word) ? word : resolve(cwd, word))
  if (path.startsWith('..') || isAbsolute(path)) return undefined
  return path.split(sep).join('/')
}

/**
 * The guardrail path a word names, if any. A word may carry its path after an option's `=` (`of=.husky/pre-commit`)
 * or behind a diff's `a/` or `b/` prefix. With `wide`, for commands that delete or overwrite whole trees, a directory
 * that holds guardrail paths counts too.
 */
const guardrailIn = (word: string, cwd: string, root: string, wide = false) => {
  const candidates = [word]
  const equals = word.indexOf('=')
  if (equals !== -1) candidates.push(word.slice(equals + 1))
  if (/^[ab]\//.test(word)) candidates.push(word.slice(2))
  for (const candidate of candidates) {
    const path = repositoryPath(candidate, cwd, root)
    if (path === undefined) continue
    if (isGuardrailPath(path) || (wide && holdsGuardrails(path)))
      return path === '' ? '.' : path
  }
  return undefined
}

/** The first guardrail path among `words`, as `guardrailIn` reads each one. */
const firstGuardrail = (
  words: ReadonlyArray<string>,
  cwd: string,
  root: string,
  wide = false,
) => {
  for (const word of words) {
    const path = guardrailIn(word, cwd, root, wide)
    if (path !== undefined) return path
  }
  return undefined
}

/** Every guardrail path among `words`, as `guardrailIn` reads each one. */
const allGuardrails = (
  words: ReadonlyArray<string>,
  cwd: string,
  root: string,
  wide = false,
) =>
  words.flatMap((word) => {
    const path = guardrailIn(word, cwd, root, wide)
    return path === undefined ? [] : [path]
  })

/**
 * The first guardrail path named anywhere in free text, such as inline code or a patch: the text is cut at characters
 * that do not appear in the repository's paths (whitespace, quotes, brackets, operators).
 */
const guardrailInText = (text: string, cwd: string, root: string) =>
  firstGuardrail(text.split(/[\s'"`()[\]{},;=<>|&$+:\\]+/), cwd, root)

// Shell commands

/** Operators that end a simple command. */
const separators = new Set([
  ';',
  '&&',
  '||',
  '|',
  '|&',
  '&',
  '(',
  ')',
  '`',
  '<(',
])

/** The operator starting at `index`, or undefined when a word character starts there. */
const operatorAt = (command: string, index: number) =>
  /^(?:&&|&>>|&>|&|\|\||\|&|\||;|\(|\)|`|\$\(|<\(|>>|>\||>&\d*-?|>|<<<|<<-?|<&\d*-?|<)/.exec(
    command.slice(index),
  )?.[0]

/**
 * Shell tokens of a command: words with quotes and escapes removed, and operators, with each heredoc's body attached
 * to its operator. It reads enough of the shell grammar to find command words, arguments, redirections and inline
 * code; it does not expand variables, globs or command substitutions inside double quotes.
 */
export const tokens = (command: string): Array<Token> => {
  const result: Array<Token> = []
  let word: string | null = null
  let lineStart = 0
  let index = 0
  const endWord = () => {
    if (word !== null) result.push({ kind: 'word', text: word })
    word = null
  }
  const readHeredocs = () => {
    for (let at = lineStart; at < result.length; at += 1) {
      const token = result[at]
      const delimiter = result[at + 1]
      if (
        token?.kind !== 'op' ||
        !token.text.startsWith('<<') ||
        token.text === '<<<' ||
        delimiter?.kind !== 'word'
      )
        continue
      const lines: Array<string> = []
      while (index < command.length) {
        const end = command.indexOf('\n', index)
        const stop = end === -1 ? command.length : end
        const line = command.slice(index, stop)
        index = stop + 1
        const bare = token.text === '<<-' ? line.replace(/^\t+/, '') : line
        if (bare === delimiter.text) break
        lines.push(line)
      }
      token.body = lines.join('\n')
    }
  }
  while (index < command.length) {
    const char = command[index] ?? ''
    if (char === "'") {
      const end = command.indexOf("'", index + 1)
      const stop = end === -1 ? command.length : end
      word = (word ?? '') + command.slice(index + 1, stop)
      index = stop + 1
    } else if (char === '"') {
      let text = ''
      let next = index + 1
      while (next < command.length && command[next] !== '"') {
        if (command[next] === '\\' && next + 1 < command.length) {
          text += command.charAt(next + 1)
          next += 2
        } else {
          text += command.charAt(next)
          next += 1
        }
      }
      word = (word ?? '') + text
      index = next + 1
    } else if (char === '\\') {
      if (command[index + 1] !== '\n')
        word = (word ?? '') + (command[index + 1] ?? '')
      index += 2
    } else if (char === '\n') {
      endWord()
      index += 1
      readHeredocs()
      result.push({ kind: 'op', text: ';' })
      lineStart = result.length
    } else if (/\s/.test(char)) {
      endWord()
      index += 1
    } else if (char === '#' && word === null) {
      const end = command.indexOf('\n', index)
      index = end === -1 ? command.length : end
    } else {
      const operator = operatorAt(command, index)
      if (operator === undefined) {
        word = (word ?? '') + char
        index += 1
      } else {
        // A number written straight before a redirection is its file descriptor, not a word.
        if (/^[<>]/.test(operator) && word !== null && /^\d+$/.test(word))
          word = null
        endWord()
        result.push({ kind: 'op', text: operator === '$(' ? '(' : operator })
        index += operator.length
      }
    }
  }
  endWord()
  return result
}

/**
 * The simple commands of a command line, split at separators, with redirections, heredocs and here-strings taken
 * out of their words.
 */
export const segments = (command: string): Array<Segment> => {
  const empty = (): Segment => ({
    heredocs: [],
    herestrings: [],
    redirects: [],
    words: [],
  })
  const result: Array<Segment> = []
  let current = empty()
  const list = tokens(command)
  for (let index = 0; index < list.length; index += 1) {
    const token = list[index]
    if (token === undefined) continue
    if (token.kind === 'word') {
      current.words.push(token.text)
      continue
    }
    if (separators.has(token.text)) {
      result.push(current)
      current = empty()
      continue
    }
    const next = list[index + 1]
    // `>&2` duplicates a file descriptor, but `>& file` writes to a file.
    const duplicates =
      /^<&|^>&./.test(token.text) ||
      (token.text === '>&' && /^(?:\d+-?|-)?$/.test(next?.text ?? ''))
    if (duplicates) continue
    if (next?.kind !== 'word') continue
    index += 1
    if (token.text === '<<<') current.herestrings.push(next.text)
    else if (token.text.startsWith('<<'))
      current.heredocs.push(token.body ?? '')
    else if (token.text !== '<') current.redirects.push(next.text)
  }
  result.push(current)
  return result.filter(
    (segment) => segment.words.length > 0 || segment.redirects.length > 0,
  )
}

/** Commands that run another command named by their arguments. */
const wrappers = new Set([
  'builtin',
  'command',
  'env',
  'exec',
  'nice',
  'nohup',
  'stdbuf',
  'sudo',
  'time',
  'timeout',
  'xargs',
])

/** Wrapper options that take a separate value, such as `xargs -I {}` or `sudo -u <user>`. */
const wrapperValueOptions = new Set([
  '-E',
  '-I',
  '-L',
  '-P',
  '-a',
  '-d',
  '-g',
  '-k',
  '-n',
  '-s',
  '-u',
])

/** Shell keywords that can come before a command in the same simple command, such as `then rm x` or `{ chmod …`. */
const keywords = new Set([
  '!',
  'do',
  'elif',
  'else',
  'if',
  'then',
  'until',
  'while',
  '{',
  '}',
])

/**
 * The command's basename and arguments, past shell keywords, variable assignments and wrappers such as `sudo` or
 * `xargs`.
 */
const commandOf = (words: ReadonlyArray<string>) => {
  let index = 0
  while (index < words.length) {
    const word = words[index] ?? ''
    if (keywords.has(word) || /^[A-Za-z_]\w*=/.test(word)) {
      index += 1
      continue
    }
    if (!wrappers.has(word.split('/').pop() ?? '')) break
    index += 1
    while (index < words.length) {
      const option = words[index] ?? ''
      if (wrapperValueOptions.has(option)) index += 2
      else if (/^-|^\d+[smhd]?$|^[A-Za-z_]\w*=/.test(option)) index += 1
      else break
    }
  }
  return {
    args: words.slice(index + 1),
    name: (words[index] ?? '').split('/').pop() ?? '',
  }
}

/** Commands that create, overwrite, move, delete or change the mode of the files their arguments name. */
const writeCommands = new Set([
  'chmod',
  'chown',
  'cp',
  'curl',
  'dd',
  'install',
  'ln',
  'mv',
  'patch',
  'rm',
  'rmdir',
  'rsync',
  'tee',
  'touch',
  'truncate',
  'unlink',
  'wget',
])

/** Write commands that delete or overwrite whole trees, so every argument counts as a destination. */
const treeCommands = new Set(['mv', 'rm', 'rmdir'])

/** Write commands that copy into their last argument, so only it counts as a destination for a whole tree. */
const copyCommands = new Set(['cp', 'install', 'ln', 'rsync'])

/** Whether a `find` command deletes or runs commands on what it finds. */
const findWrites = (name: string, args: ReadonlyArray<string>) =>
  name === 'find' &&
  args.some((arg) => /^-(?:delete|exec|execdir|ok|okdir|fprint)/.test(arg))

/** Git subcommands that rewrite working-tree files named by their arguments. */
const gitWriteSubcommands = new Set([
  'am',
  'apply',
  'checkout',
  'clean',
  'mv',
  'restore',
  'rm',
])

/** Git global options that take a separate value. */
const gitValueOptions = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
])

/** The git subcommand and its arguments, past git's global options. */
const gitSubcommand = (args: ReadonlyArray<string>) => {
  let index = 0
  while (index < args.length && (args[index] ?? '').startsWith('-'))
    index += gitValueOptions.has(args[index] ?? '') ? 2 : 1
  return { args: args.slice(index + 1), name: args[index] ?? '' }
}

const isShell = (name: string) => /^(?:bash|sh|zsh|dash|ksh|fish)$/.test(name)

const isInterpreter = (name: string) =>
  isShell(name) ||
  /^(?:python[\d.]*|pypy[\d.]*|node|nodejs|deno|bun|perl|ruby|php|awk|gawk|mawk|nawk)$/.test(
    name,
  )

/** The option that makes an interpreter run code given on its command line. */
const inlineOption = (name: string) => {
  if (/^(?:python|pypy)/.test(name)) return /^-\w*c$/
  if (/^(?:node|nodejs|bun)$/.test(name))
    return /^(?:-e|-p|-pe|--eval|--print|--input-type)(?:=.*)?$/
  if (name === 'deno') return /^eval$/
  if (/^(?:perl|ruby)$/.test(name)) return /^-\w*[eE]\w*$/
  if (name === 'php') return /^-r$/
  return /^-\w*c\w*$/
}

/**
 * Whether an interpreter runs code from its command line or stdin (a heredoc, a here-string or a pipe) rather than
 * from a script file. An awk program is inline unless it comes from `-f`.
 */
const runsInlineCode = (name: string, args: ReadonlyArray<string>) => {
  if (/awk$/.test(name)) return !args.includes('-f')
  const option = inlineOption(name)
  return (
    args.some((arg) => option.test(arg) || arg === '-') ||
    args.every((arg) => arg.startsWith('-'))
  )
}

/** The shell code a shell segment runs inline: its `-c` string, or the heredocs and here-strings it reads. */
const inlineShellCode = (args: ReadonlyArray<string>, segment: Segment) => {
  const option = args.findIndex((arg) => /^-\w*c\w*$/.test(arg))
  if (option !== -1) return [args[option + 1] ?? '']
  return [...segment.heredocs, ...segment.herestrings]
}

/**
 * Calls in inline code that may write a file, in the interpreters `isInterpreter` names: write and file-system calls
 * (`writeFileSync`, `createWriteStream`, `write_text`, `os.rename`, `shutil.copyfile`, `file_put_contents`), `open`
 * with a writing mode, and shell commands run from the code.
 */
const writeLikeCode =
  /write|appendFile|unlink|rename|copyfile|copy2|copytree|copyFile|cpSync|shutil\.move|os\.remove|rmtree|rmdir|rmSync|truncate|symlink|chmod|put_contents|fopen|\bopen(?:Sync)?\s*\([^,)]*,\s*['"](?:[^'"]*[wax+]|>)|\b(?:rm|cp|mv|sed|tee)\b/i

/** An awk `print` or `printf` that sends its output to a file. */
const awkWritesFile = /\bprintf?\b[^;}]*>/

/** Whether the arguments switch on in-place editing, for `sed`, `perl` or `ruby`. */
const editsInPlace = (args: ReadonlyArray<string>) =>
  args.some((arg) => /^-[a-zA-Z]*i|^--in-place/.test(arg))

/**
 * The guardrail paths a Bash command may write to, as the PreToolUse tripwire reads it, each with how the command
 * reaches it, in command order. `cwd` is the directory the command starts in and `root` the repository's top level.
 */
export const guardrailWrites = (
  command: string,
  cwd: string,
  root: string,
  depth = 0,
): Array<{ path: string; how: string }> => {
  const found: Array<{ path: string; how: string }> = []
  const add = (path: string, how: string) => {
    if (!found.some((match) => match.path === path)) found.push({ how, path })
  }
  let directory = cwd
  let movedInto: string | undefined = undefined
  for (const segment of segments(command)) {
    const { args, name } = commandOf(segment.words)
    const redirects = segment.redirects.filter(
      (target) => target !== '/dev/null',
    )
    for (const path of allGuardrails(redirects, directory, root))
      add(path, 'output redirection')

    const inPlace = /^(?:g?sed|perl|ruby)$/.test(name) && editsInPlace(args)
    const git = name === 'git' ? gitSubcommand(args) : undefined
    const inline = isInterpreter(name) && runsInlineCode(name, args)
    const writes =
      redirects.length > 0 ||
      writeCommands.has(name) ||
      findWrites(name, args) ||
      inPlace ||
      (git !== undefined && gitWriteSubcommands.has(git.name)) ||
      inline
    if (writes && movedInto !== undefined)
      add(movedInto, 'cd into it, then a write')

    if (name === 'cd' || name === 'pushd') {
      const target = args.find((arg) => !arg.startsWith('-'))
      if (target !== undefined && !target.startsWith('~')) {
        movedInto ??= guardrailIn(target, directory, root)
        directory = resolve(directory, target)
      }
      continue
    }

    if (writeCommands.has(name) || findWrites(name, args)) {
      const operands = args.filter((arg) => !arg.startsWith('-'))
      for (const path of [
        ...allGuardrails(args, directory, root),
        ...(treeCommands.has(name)
          ? allGuardrails(operands, directory, root, true)
          : []),
        ...(copyCommands.has(name)
          ? allGuardrails(operands.slice(-1), directory, root, true)
          : []),
      ])
        add(path, name)
    }
    if (inPlace)
      for (const path of allGuardrails(args, directory, root))
        add(path, `${name} -i`)
    if (git !== undefined && gitWriteSubcommands.has(git.name)) {
      const patch = git.name === 'apply' || git.name === 'am'
      // A checkout's first operand is a ref unless `--` says where the paths start; `git checkout .` is a path.
      const separator = git.args.indexOf('--')
      const operands = git.args.filter((arg) => !arg.startsWith('-'))
      const paths =
        separator !== -1
          ? git.args.slice(separator + 1)
          : git.name === 'checkout' && operands[0] !== '.'
            ? operands.slice(1)
            : operands
      const patched = patch
        ? guardrailInText(
            [...segment.heredocs, ...segment.herestrings].join('\n'),
            directory,
            root,
          )
        : undefined
      for (const path of [
        ...allGuardrails(git.args, directory, root),
        ...(patch ? [] : allGuardrails(paths, directory, root, true)),
        ...(patched === undefined ? [] : [patched]),
      ])
        add(path, `git ${git.name}`)
    }
    if (inline && isShell(name)) {
      if (depth < 3)
        for (const code of inlineShellCode(args, segment))
          for (const match of guardrailWrites(code, directory, root, depth + 1))
            add(match.path, match.how)
    } else if (inline) {
      const code = [...args, ...segment.heredocs, ...segment.herestrings].join(
        '\n',
      )
      const path = guardrailInText(code, directory, root)
      const writesFile =
        writeLikeCode.test(code) ||
        (/awk$/.test(name) && awkWritesFile.test(code))
      if (path !== undefined && writesFile) add(path, `inline ${name} code`)
    }
  }
  return found
}

/**
 * Whether a Bash command may write to a guardrail file, as the PreToolUse tripwire reads it: the reason to ask a
 * person, naming every guardrail path it found, or undefined.
 */
export const guardrailWrite = (
  command: string,
  cwd: string,
  root: string,
): string | undefined => {
  const found = guardrailWrites(command, cwd, root)
  if (found.length === 0) return undefined
  const list = found.map(({ how, path }) => `${path} (${how})`).join(', ')
  return (
    `This shell command may write to guardrail paths: ${list}. Guardrail files change the rules agents work ` +
    'under, so a person approves every change to them (docs/engineering/git-workflow.md#guardrail-changes). ' +
    'Approve it only if you intend these changes.'
  )
}

// Git

/** A `git` command of the check did not succeed. It prints as Node's error for the same failure does. */
class GitFailed extends Schema.TaggedError<GitFailed>()('GitFailed', {
  detail: Schema.String,
}) {
  override toString(): string {
    return `Error: ${this.detail}`
  }
}

const gitTimeout = '5 seconds'
const maxOutput = 64 * 1024 * 1024

// `--no-optional-locks` keeps `git status` from taking the index lock, so the hook never makes another git command
// in the same checkout fail on `index.lock`.
const gitCapture = (cwd: string, args: ReadonlyArray<string>, input?: string) =>
  Git.use((git) =>
    git.capture(cwd, ['--no-optional-locks', ...args], {
      timeout: gitTimeout,
      ...(input === undefined ? {} : { input }),
    }),
  )

/** What Node's `execFileSync` says of a `git` that could not be spawned, or that ran and did not succeed. */
const failureDetail = (error: unknown, args: ReadonlyArray<string>) => {
  const reason = field(error, 'reason')
  // The spawner names the step that failed: any step but `spawn` means `git` had started.
  if (field(reason, 'method') !== 'spawn')
    return `Command failed: git ${['--no-optional-locks', ...args].join(' ')}`
  const code = field(field(reason, 'cause'), 'code')
  return `spawnSync git ${typeof code === 'string' ? code : 'ENOENT'}`
}

const gitBytes = Effect.fnUntraced(function* (
  cwd: string,
  args: ReadonlyArray<string>,
  input?: string,
) {
  const result = yield* gitCapture(cwd, args, input).pipe(
    Effect.mapError(
      (error) =>
        new GitFailed({
          detail:
            error._tag === 'GitTimeoutError'
              ? 'spawnSync git ETIMEDOUT'
              : failureDetail(error.cause, args),
        }),
    ),
  )
  if (result.stdout.length > maxOutput)
    return yield* new GitFailed({ detail: 'spawnSync git ENOBUFS' })
  if (result.exitCode !== 0)
    return yield* new GitFailed({
      detail: failureDetail(undefined, args),
    })
  return Buffer.from(result.stdout)
})

const gitText = (cwd: string, args: ReadonlyArray<string>, input?: string) =>
  gitBytes(cwd, args, input).pipe(Effect.map((bytes) => bytes.toString('utf8')))

// The whole cause: in `committedChanges`, a record field of the wrong type throws inside `Effect.suspend`, a defect.
const orUndefined = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(Effect.catchCause(() => Effect.succeed(undefined)))

const gitOrUndefined = (cwd: string, args: ReadonlyArray<string>) =>
  orUndefined(gitText(cwd, args))

/** The repository's top level for `cwd`, or undefined outside a Git working tree. */
export const repositoryRoot = (cwd: string) =>
  gitOrUndefined(cwd, ['rev-parse', '--show-toplevel']).pipe(
    Effect.map((root) => root?.trim()),
  )

// Working-tree record

const hash = (content: string | Uint8Array) =>
  createHash('sha256').update(content).digest('hex')

const contentHash = (file: string) => {
  if (!existsSync(file)) return 'missing'
  const stat = lstatSync(file)
  if (stat.isSymbolicLink()) return `link:${file}`
  if (!stat.isFile()) return 'not-a-file'
  return hash(readFileSync(file))
}

/**
 * The content hash of every guardrail file Git reports as changed, added, deleted, untracked or ignored in the
 * working tree, by repository-relative path. Ignored files count because some guardrail files are ignored, such as
 * `.claude/settings.local.json` and the Husky shims in `.husky/_/`. Files that match `HEAD` and the index are left
 * out, so the record stays small.
 */
export const changedGuardrailFiles = Effect.fnUntraced(function* (
  root: string,
) {
  const status = yield* gitText(root, [
    'status',
    '--porcelain=v1',
    '-z',
    '--untracked-files=all',
    '--ignored=matching',
    '--no-renames',
  ])
  const files: Files = {}
  for (const entry of status.split('\0')) {
    const path = entry.slice(3)
    if (entry.length < 4 || !isGuardrailPath(path)) continue
    // Git lists an ignored directory as one entry; hash the files in it, so a change inside it shows. A nested
    // checkout, such as a worktree under `.claude/worktrees/`, is another repository: record it as one entry.
    const nested = path.endsWith('/') && existsSync(join(root, path, '.git'))
    if (nested) {
      files[path] = 'nested-repository'
      continue
    }
    const inside = path.endsWith('/')
      ? readdirSync(join(root, path), { recursive: true, withFileTypes: true })
          .filter((item) => !item.isDirectory())
          .map((item) =>
            relative(root, join(item.parentPath, item.name))
              .split(sep)
              .join('/'),
          )
          .filter((file) => !/(?:^|\/)(?:node_modules|\.git)\//.test(file))
      : [path]
    for (const file of inside) files[file] = contentHash(join(root, file))
  }
  return files
})

/** The content hash of `path` in commit `revision`, `missing` when the commit lacks it, or undefined without a commit. */
const committedHash = Effect.fnUntraced(function* (
  root: string,
  revision: string | null | undefined,
  path: string,
) {
  if (revision === null || revision === undefined) return undefined
  const blob = yield* orUndefined(
    gitBytes(root, ['cat-file', 'blob', `${revision}:${path}`]),
  )
  return blob === undefined ? 'missing' : hash(blob)
})

const revision = (root: string, name: string) =>
  gitOrUndefined(root, ['rev-parse', '--verify', '--quiet', name]).pipe(
    Effect.map((sha) => sha?.trim() || null),
  )

/**
 * The commits whose side of a merge, cherry-pick or revert Git has left staged after stopping on a conflict, or
 * after `--no-commit`. Content from them was brought in from elsewhere, not written by the command.
 */
const pendingSides = Effect.fnUntraced(function* (root: string) {
  const found = yield* Effect.forEach(
    ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'],
    (ref) =>
      revision(root, ref).pipe(Effect.map((sha) => ({ ref, sha: sha ?? '' }))),
    { concurrency: 'unbounded' },
  )
  return found.filter(({ sha }) => sha !== '')
})

/**
 * The guardrail paths whose content in `after` differs from `before` and from every content `known` holds for them,
 * plus paths in `before` that no longer exist and left `git status` with it: an untracked or ignored file a command
 * deleted (`exists` says whether a path is on disk). A file that became clean is not a change here;
 * `committedChanges` covers files a command committed.
 */
export const changedSince = (
  before: Files,
  after: Files,
  known: Contents = {},
  exists: (path: string) => boolean = () => true,
): Array<string> => {
  const isKnown = (path: string, content: string) =>
    (known[path] ?? []).includes(content)
  const changed = Object.keys(after).filter(
    (path) =>
      before[path] !== after[path] && !isKnown(path, after[path] as string),
  )
  // A deleted file was on disk when the record was taken, so each deletion is new: the next record no longer has it.
  const deleted = Object.keys(before).filter(
    (path) => !(path in after) && before[path] !== 'missing' && !exists(path),
  )
  return [...new Set([...changed, ...deleted])].sort()
}

/** The object names that branches, remote-tracking branches, tags and the stash point at, one per line. */
const refCommits = (root: string) =>
  gitOrUndefined(root, [
    'for-each-ref',
    '--format=%(objectname)',
    'refs/heads',
    'refs/remotes',
    'refs/tags',
    'refs/stash',
  ])

/** A hash of text with all whitespace removed, so a formatter's reflow of a Markdown file keeps it. */
const looseHash = (content: string | Buffer) =>
  hash(String(content).replace(/\s+/g, ''))

/** The loose hash of every Markdown file in a record, read from the working tree. */
const looseHashes = (root: string, files: Files): Files =>
  Object.fromEntries(
    Object.keys(files)
      .filter((path) => path.endsWith('.md') && files[path] !== 'missing')
      .flatMap((path): Array<[string, string]> => {
        const file = join(root, path)
        return lstatSync(file, { throwIfNoEntry: false })?.isFile()
          ? [[path, looseHash(readFileSync(file))]]
          : []
      }),
  )

/**
 * Whether a merge, cherry-pick or revert that this command started, and that stopped on a conflict or with
 * `--no-commit`, explains a guardrail file: its side changed the file, and the file still holds what Git wrote,
 * either its merge result (the working tree matches the index) or a conflict waiting to be resolved.
 */
const explainedByMerge = Effect.fnUntraced(function* (
  root: string,
  record: GuardrailRecord,
  path: string,
) {
  const started = (yield* pendingSides(root)).filter(
    ({ sha }) => !(record.sides ?? []).includes(sha),
  )
  for (const { ref, sha } of started) {
    const base =
      ref === 'MERGE_HEAD'
        ? (yield* gitOrUndefined(root, [
            'merge-base',
            record.head ?? '',
            sha,
          ]))?.trim()
        : `${sha}^`
    if (
      base === undefined ||
      (yield* committedHash(root, base, path)) ===
        (yield* committedHash(root, sha, path))
    )
      continue
    const conflicted =
      ((yield* gitOrUndefined(root, ['ls-files', '-u', '--', path])) ?? '') !==
      ''
    const staged = yield* revision(root, `:${path}`)
    const written = (yield* gitOrUndefined(root, [
      'hash-object',
      '--',
      path,
    ]))?.trim()
    if (conflicted || (staged !== null && staged === written)) return true
  }
  return false
})

/** Whether a path is at or under one the PreToolUse ask named, or matches a glob it named. */
const askedFor = (record: GuardrailRecord, path: string) =>
  (record.askedPaths ?? []).some(
    (asked) =>
      asked === '.' ||
      path === asked ||
      path.startsWith(`${asked}/`) ||
      (asked.includes('*') && matchesPattern(path, asked)),
  )

/** Whether Markdown content differs only in whitespace from the record's working-tree content or its HEAD's. */
const onlyWhitespace = Effect.fnUntraced(function* (
  root: string,
  record: GuardrailRecord,
  path: string,
  content: string | Buffer | undefined,
) {
  if (!path.endsWith('.md') || content === undefined) return false
  const now = looseHash(content)
  const atHead =
    record.head === null
      ? undefined
      : yield* gitOrUndefined(root, [
          'cat-file',
          'blob',
          `${record.head}:${path}`,
        ])
  return (
    now === record.loose?.[path] ||
    (atHead !== undefined && now === looseHash(atHead))
  )
})

/**
 * Whether a working-tree change to a guardrail file has an explanation that does not need a person: a path the ask
 * named; a Husky shim created from nothing (without shims Git runs no hooks, so creating them weakens nothing);
 * content equal to the record's HEAD, as after `git reset`; a Markdown change that is only whitespace (a formatter);
 * an untracked file `git stash` moved into a new stash (ignored files are in force, so stashing them away is
 * reported); a file a merge the command started brought in (`explainedByMerge`); or a file `git merge --abort`
 * removed after an earlier merge added it.
 */
const explained = Effect.fnUntraced(function* (
  root: string,
  record: GuardrailRecord,
  path: string,
) {
  if (askedFor(record, path)) return true
  if (path.startsWith('.husky/_/') && !(path in record.before)) return true
  const file = join(root, path)
  const onDisk = lstatSync(file, { throwIfNoEntry: false })?.isFile() === true
  const content = onDisk ? readFileSync(file) : undefined
  const atHead = yield* committedHash(root, record.head, path)
  if (content !== undefined && hash(content) === atHead) return true
  if (yield* onlyWhitespace(root, record, path, content)) return true
  const stash = yield* revision(root, 'refs/stash')
  const ignored =
    (yield* gitOrUndefined(root, [
      'check-ignore',
      '--quiet',
      '--no-index',
      path,
    ])) !== undefined
  if (!onDisk && !ignored && stash !== null && stash !== record.stash) {
    const stashed: Array<string | undefined> = []
    for (const commit of [stash, `${stash}^3`])
      stashed.push(yield* committedHash(root, commit, path))
    if (stashed.includes(record.before[path])) return true
  }
  if (!onDisk && (yield* pendingSides(root)).length === 0) {
    for (const sha of record.sides ?? [])
      if ((yield* committedHash(root, sha, path)) === record.before[path])
        return true
  }
  return yield* explainedByMerge(root, record, path)
})

/** The tree Git's own merge of two commits produces, conflicts included, or undefined. */
const mergeTree = Effect.fnUntraced(function* (
  root: string,
  ours: string,
  theirs: string,
) {
  // A conflicted merge exits 1 and still prints its tree.
  const result = yield* orUndefined(
    gitCapture(root, [
      'merge-tree',
      '--write-tree',
      '--no-messages',
      ours,
      theirs,
    ]),
  )
  const tree =
    result === undefined
      ? undefined
      : Buffer.from(result.stdout).toString('utf8').split('\n')[0]?.trim()
  return tree === undefined || tree === '' ? undefined : tree
})

/**
 * The guardrail files a command changed and committed in the same call, on any branch, including one it switched
 * away from again, each with its committed content. It reads every commit reachable from a ref or the reflog whose
 * committer time is after the record, which leaves out commits fetched from elsewhere. A committed guardrail file
 * passes when its content in that commit is unchanged from the record's HEAD (an amend that kept it), is the record's
 * working-tree content, is one `known` holds for it, differs from either only in Markdown whitespace (lint-staged
 * inside `git commit`), or, in a merge commit, is the other parent's or Git's own merge result.
 */
export const committedChanges = Effect.fnUntraced(function* (
  root: string,
  record: GuardrailRecord,
  known: Contents = {},
) {
  if (record.head === null) return []
  const made = yield* orUndefined(
    // Inside `suspend`, so that a throw from a record field of the wrong type, such as `tips` that is not a list, is
    // caught like a failed command.
    Effect.suspend(() =>
      gitText(
        root,
        [
          'rev-list',
          '--all',
          '--reflog',
          `--since=@${record.time - 2}`,
          '--stdin',
        ],
        (record.tips ?? []).map((tip) => `^${tip}\n`).join(''),
      ),
    ),
  )
  if (made === undefined) return []
  const found = new Map<string, string>()
  for (const sha of made.split('\n').filter(Boolean)) {
    const parents = (
      (yield* gitOrUndefined(root, [
        'rev-list',
        '--parents',
        '-n',
        '1',
        sha,
      ])) ?? ''
    )
      .trim()
      .split(' ')
      .slice(1)
    const merged =
      parents.length === 2
        ? yield* mergeTree(root, parents[0] ?? '', parents[1] ?? '')
        : undefined
    const files = yield* gitOrUndefined(root, [
      'diff-tree',
      '--root',
      '--no-commit-id',
      '--name-only',
      '--no-renames',
      '-r',
      '-z',
      ...(parents.length > 1 ? [parents[0] ?? '', sha] : [sha]),
    ])
    for (const path of (files ?? '').split('\0')) {
      if (path === '' || !isGuardrailPath(path)) continue
      const content = yield* committedHash(root, sha, path)
      const accepted = [
        yield* committedHash(root, record.head, path),
        record.before[path],
        ...(known[path] ?? []),
      ]
      for (const parent of parents.slice(1))
        accepted.push(yield* committedHash(root, parent, path))
      accepted.push(yield* committedHash(root, merged, path))
      if (accepted.includes(content)) continue
      const blob = yield* gitOrUndefined(root, [
        'cat-file',
        'blob',
        `${sha}:${path}`,
      ])
      if (yield* onlyWhitespace(root, record, path, blob)) continue
      found.set(path, content ?? 'missing')
    }
  }
  return [...found]
    .map(([path, content]) => ({ content, path }))
    .filter(({ path }) => !askedFor(record, path))
    .sort((a, b) => a.path.localeCompare(b.path))
})

const recordDirectory = () => join(tmpdir(), 'pathable-guardrail-writes')

// The hook input's fields are not checked, so a name is made from whatever they print as.
const asText = (value: unknown) => String(value)

const recordName = (...parts: ReadonlyArray<unknown>) =>
  `${hash(parts.map((part) => asText(part ?? '')).join('\0')).slice(0, 32)}.json`

/** Where the record for one tool call lives, outside the repository so it never shows in `git status`. */
export const recordFile = (root: string, input: unknown): string =>
  join(
    recordDirectory(),
    recordName(root, field(input, 'session_id'), field(input, 'tool_use_id')),
  )

/**
 * Where the session's state lives: `known`, every guardrail file content a before-record has seen in this session and
 * working tree, so a command that moves known content back, such as `git stash pop` after `git stash`, is not
 * reported; and `reported`, content the after-check has reported, which never becomes known, so a command that writes
 * it again is reported again.
 */
const knownFile = (root: string, input: unknown) =>
  join(
    recordDirectory(),
    'sessions',
    recordName(root, field(input, 'session_id')),
  )

const readJson = (file: string, fallback: unknown): unknown => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as unknown
  } catch {
    return fallback
  }
}

/** Adds each path's content in `files` to `contents`, except what `unless` holds for that path. */
const remember = (
  contents: Contents,
  files: Files,
  unless: Contents = {},
): Contents => {
  const result: Contents = { ...contents }
  for (const [path, content] of Object.entries(files))
    if (
      !(result[path] ?? []).includes(content) &&
      !(unless[path] ?? []).includes(content)
    )
      result[path] = [...(result[path] ?? []), content]
  return result
}

const readSession = (file: string) => {
  const session = readJson(file, {})
  return {
    known: (field(session, 'known') ?? {}) as Contents,
    reported: (field(session, 'reported') ?? {}) as Contents,
  }
}

/** Removes records older than a day, left by commands a person refused, and session files older than a week. */
const prune = () => {
  const now = Date.now()
  for (const [directory, age] of [
    [recordDirectory(), 24 * 60 * 60 * 1000],
    [join(recordDirectory(), 'sessions'), 7 * 24 * 60 * 60 * 1000],
  ] as const) {
    if (!existsSync(directory)) continue
    for (const name of readdirSync(directory)) {
      const file = join(directory, name)
      const stat = statSync(file, { throwIfNoEntry: false })
      if (stat?.isFile() && now - stat.mtimeMs > age)
        rmSync(file, { force: true })
    }
  }
}

const localSettings = '.claude/settings.local.json'

const blockReason = (paths: ReadonlyArray<string>) =>
  `Stop: this shell command changed guardrail files that the hook did not ask a person about: ${paths.join(', ')}. ` +
  'Guardrail files change the rules agents work under, so a person approves every change to them ' +
  '(docs/engineering/git-workflow.md#guardrail-changes). Do not build on, commit or push this change, and do not ' +
  'try to undo it with another shell command. Tell the person which guardrail files changed and why, and ask them ' +
  'to review the change before you go on.' +
  (paths.includes(localSettings)
    ? ` Claude Code also writes ${localSettings} when a person chooses not to be asked again for a command; if ` +
      'that is what happened, say so and let the person confirm it.'
    : '')

// Hooks

const allow: Decision = { kind: 'allow' }

/** The Bash command a tool call carries, or undefined for any other tool call. */
const bashCommand = (input: unknown) => {
  if (field(input, 'tool_name') !== 'Bash') return undefined
  const command = field(field(input, 'tool_input'), 'command')
  return typeof command === 'string' ? command : undefined
}

const inputCwd = (input: unknown) => {
  const cwd = field(input, 'cwd')
  return typeof cwd === 'string' ? cwd : process.cwd()
}

/** Writes the record and the session state the after-check reads. */
const record = Effect.fnUntraced(function* (
  root: string,
  input: unknown,
  command: string,
  cwd: string,
) {
  // These only read, so they run at once: every Bash call waits for this hook.
  const [before, head, pending, stash, refs] = yield* Effect.all(
    [
      changedGuardrailFiles(root),
      revision(root, 'HEAD'),
      pendingSides(root),
      revision(root, 'refs/stash'),
      refCommits(root),
    ],
    { concurrency: 'unbounded' },
  )
  mkdirSync(join(recordDirectory(), 'sessions'), { recursive: true })
  prune()
  const sessionFile = knownFile(root, input)
  const session = readSession(sessionFile)
  writeFileSync(
    sessionFile,
    JSON.stringify({
      known: remember(session.known, before, session.reported),
      reported: session.reported,
    }),
  )
  const file = recordFile(root, input)
  const askedPaths = guardrailWrites(command, cwd, root).map(
    (match) => match.path,
  )
  const loose = looseHashes(root, before)
  const sides = pending.map(({ sha }) => sha)
  // The after-check leaves out what HEAD, the branches, remote-tracking branches, tags and the stash reach here.
  const tips = [
    ...new Set([...(refs ?? '').split('\n'), head ?? ''].filter(Boolean)),
  ]
  // The key order is part of the file's format.
  const saved: GuardrailRecord = {
    askedPaths,
    before,
    head,
    loose,
    sides,
    stash,
    tips,
    time: Math.floor(Date.now() / 1000),
  }
  writeFileSync(file, JSON.stringify(saved))
})

/**
 * The PreToolUse decision for a tool call: ask a person when a Bash command may write to a guardrail file, and
 * otherwise allow it. For every Bash command it records the changed guardrail files for the PostToolUse check.
 */
export const preToolUse = Effect.fnUntraced(function* (input: unknown) {
  const command = bashCommand(input)
  if (command === undefined) return allow
  const cwd = inputCwd(input)
  const root = yield* repositoryRoot(cwd)
  if (root === undefined) return allow
  const reason = guardrailWrite(command, cwd, root)
  const decision: Decision =
    reason === undefined ? allow : { kind: 'ask', reason }
  const streams = yield* HookStreams
  // The ask must not depend on the record: without one the after-check allows, and the person sees why here.
  yield* record(root, input, command, cwd).pipe(
    Effect.catchCause((cause) =>
      streams.writeStderr(
        `guardrail-write hook: could not record guardrail files (${String(Cause.squash(cause))}); the after-check is skipped.\n`,
      ),
    ),
  )
  return decision
})

/**
 * The PostToolUse and PostToolUseFailure decision for a tool call: block, which feeds the reason back to the agent,
 * when a Bash command changed or committed a guardrail file that the PreToolUse check did not ask a person about
 * and that `explained` does not account for, and otherwise allow it.
 */
export const postToolUse = Effect.fnUntraced(function* (input: unknown) {
  if (bashCommand(input) === undefined) return allow
  const root = yield* repositoryRoot(inputCwd(input))
  if (root === undefined) return allow
  const file = recordFile(root, input)
  const saved = readJson(file, undefined) as GuardrailRecord | undefined
  rmSync(file, { force: true })
  if (saved === undefined) return allow
  const sessionFile = knownFile(root, input)
  const session = readSession(sessionFile)
  const after = yield* changedGuardrailFiles(root)
  const working: Array<{ content: string; path: string }> = []
  for (const path of changedSince(
    saved.before,
    after,
    session.known,
    (candidate) => existsSync(join(root, candidate)),
  ))
    if (!(yield* explained(root, saved, path)))
      working.push({ content: after[path] ?? 'missing', path })
  const committed = yield* committedChanges(root, saved, session.known)
  const changed = [...working, ...committed]
  if (changed.length === 0) return allow
  // The next record holds a working-tree change, so it is reported once; its content is never treated as known.
  const reported = remember(
    session.reported,
    Object.fromEntries(changed.map(({ content, path }) => [path, content])),
  )
  writeFileSync(sessionFile, JSON.stringify({ known: session.known, reported }))
  const paths = [...new Set(changed.map(({ path }) => path))].sort()
  const blocked: Decision = { kind: 'block', reason: blockReason(paths) }
  return blocked
})

/** The hook's exit code, stdout, and stderr for a decision, as Claude Code reads them. */
export const hookOutput = (decision: Decision) => {
  if (decision.kind === 'block')
    return { exitCode: 2, stderr: decision.reason, stdout: '' }
  if (decision.kind === 'allow') return { exitCode: 0, stderr: '', stdout: '' }
  const output = {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: decision.reason,
    },
  }
  return { exitCode: 0, stderr: '', stdout: `${JSON.stringify(output)}\n` }
}

// `JSON.parse` and not a schema: input that is not JSON ends the hook with exit code 1, and no field is required.
const hook = Effect.gen(function* () {
  const streams = yield* HookStreams
  const input = JSON.parse(yield* streams.input) as unknown
  const event = field(input, 'hook_event_name')
  const decision =
    event === 'PostToolUse' || event === 'PostToolUseFailure'
      ? yield* postToolUse(input)
      : yield* preToolUse(input)
  const output = hookOutput(decision)
  yield* streams.writeStdout(output.stdout)
  yield* streams.writeStderr(output.stderr)
  yield* streams.setExitCode(output.exitCode)
})

/**
 * Answers the PreToolUse, PostToolUse or PostToolUseFailure input `input` (a command that exits non-zero ends in
 * PostToolUseFailure) on this process's streams and exit code.
 */
export const run = (input: string): Promise<void> =>
  Effect.runPromise(
    hook.pipe(
      // As a native `Error`, Node's crash report keeps the old hook's error line, `Error: Command failed: git ...`.
      Effect.catchTag('GitFailed', (error) =>
        Effect.die(new Error(error.detail)),
      ),
      Effect.provide(Layer.mergeAll(Git.layer, HookStreams.layer(input))),
    ),
  )
