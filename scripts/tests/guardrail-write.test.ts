import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, it } from '@effect/vitest'
import {
  HookStreams,
  HookStreamsTest,
} from '@pathableai/tooling/claude-code-hook'
import { Git, GitProcessError } from '@pathableai/tooling/git'
import { Effect, Layer, PlatformError } from 'effect'

import {
  changedSince,
  guardrailWrite,
  hookOutput,
  isGuardrailPath,
  postToolUse,
  preToolUse,
  segments,
} from '../guardrail-write.ts'
import { sampleRepo } from './support.mjs'

const services = Layer.mergeAll(Git.layer, HookStreams.layerTest(''))
const root = '/work/styles'
const asks = (command: string, cwd = root) =>
  guardrailWrite(command, cwd, root) !== undefined

interface AskOutput {
  readonly hookSpecificOutput: {
    readonly permissionDecision: string
    readonly permissionDecisionReason: string
  }
}

describe('guardrail paths', () => {
  it('matches guardrail files and the directories that hold them', () => {
    for (const path of [
      '.github',
      '.github/workflows/ci.yml',
      '.claude/settings.json',
      'scripts/claude/no-suppressions-hook.ts',
      '.agents/orchestration.yml',
      '.agents/roles/code-reviewer.md',
      '.agents/verification-harness.md',
      'scripts/guardrail-paths.ts',
      'packages/react/tsconfig.json',
      'packages/styles/AGENTS.md',
      'package.json',
      'pnpm-workspace.yaml',
    ])
      assert.equal(isGuardrailPath(path), true, path)
    for (const path of [
      'scripts',
      'docs',
      'packages/react/package.json',
      'packages/styles/src/_tokens.scss',
      'README.md',
    ])
      assert.equal(isGuardrailPath(path), false, path)
  })
})

describe('reading shell commands', () => {
  it('splits simple commands and takes redirections out of their words', () => {
    assert.deepEqual(
      segments('git log -- .github 2>/dev/null | tee out.txt && echo "a > b"'),
      [
        {
          heredocs: [],
          herestrings: [],
          redirects: ['/dev/null'],
          words: ['git', 'log', '--', '.github'],
        },
        {
          heredocs: [],
          herestrings: [],
          redirects: [],
          words: ['tee', 'out.txt'],
        },
        {
          heredocs: [],
          herestrings: [],
          redirects: [],
          words: ['echo', 'a > b'],
        },
      ],
    )
  })

  it('attaches heredoc bodies without reading them as commands', () => {
    const [cat, next] = segments(
      "cat <<'EOF' > notes.txt\ndon't > .github/x\nEOF\necho done",
    )
    assert.deepEqual(cat?.heredocs, ["don't > .github/x"])
    assert.deepEqual(cat?.redirects, ['notes.txt'])
    assert.deepEqual(next?.words, ['echo', 'done'])
  })
})

describe('the PreToolUse tripwire', () => {
  it('asks for redirections into guardrail files', () => {
    assert.equal(asks('echo x > .github/workflows/new.yml'), true)
    assert.equal(asks('echo x >> AGENTS.md'), true)
    assert.equal(asks('printf x 1> package.json'), true)
    assert.equal(asks('cmd &> .claude/settings.json'), true)
    assert.equal(
      asks("cat <<'EOF' > .husky/pre-commit\nnpx lint-staged\nEOF"),
      true,
    )
    assert.equal(asks('echo x > /work/styles/scripts/claude/hook.mjs'), true)
  })

  it('asks for write commands that name a guardrail path', () => {
    assert.equal(asks('echo x | tee -a .github/CODEOWNERS'), true)
    assert.equal(asks('sudo tee .claude/settings.json < /tmp/s'), true)
    assert.equal(asks('cp /tmp/hook.mjs scripts/claude/hook.mjs'), true)
    assert.equal(asks('mv /tmp/ci.yml .github/workflows/ci.yml'), true)
    assert.equal(asks('rm -f eslint.config.js'), true)
    assert.equal(asks('install -m 644 /tmp/x .github/x'), true)
    assert.equal(asks('dd if=/tmp/x of=.husky/pre-push'), true)
    assert.equal(
      asks('ls /tmp/*.yml | xargs -I {} cp {} .github/workflows/'),
      true,
    )
    assert.equal(asks('rm -rf .github'), true)
  })

  it('asks for in-place edits of guardrail files', () => {
    assert.equal(asks("sed -i 's/a/b/' .markdownlint.json"), true)
    assert.equal(asks("sed -i.bak -e 's/a/b/' commitlint.config.cjs"), true)
    assert.equal(asks("perl -pi -e 's/a/b/' .husky/pre-commit"), true)
    assert.equal(asks("sed -n '1,10p' .markdownlint.json"), false)
  })

  it('asks for git commands that rewrite guardrail files', () => {
    assert.equal(asks('git checkout main -- .github/workflows/ci.yml'), true)
    assert.equal(
      asks('git restore --source=HEAD~1 scripts/guardrail-paths.ts'),
      true,
    )
    assert.equal(asks('git -C /work/styles rm --cached AGENTS.md'), true)
    assert.equal(
      asks(
        "git apply <<'EOF'\ndiff --git a/.github/x.yml b/.github/x.yml\n--- a/.github/x.yml\nEOF",
      ),
      true,
    )
    assert.equal(asks('git checkout -b fix/ring origin/main'), false)
    assert.equal(asks('git log --oneline -- .github/'), false)
  })

  it('asks for inline interpreter code that names a guardrail path and writes', () => {
    assert.equal(
      asks(`python3 -c "open('.github/workflows/a.yml', 'w').write('x')"`),
      true,
    )
    assert.equal(
      asks(
        "python3 - <<'EOF'\nfrom pathlib import Path\nPath('.claude/settings.json').write_text('{}')\nEOF",
      ),
      true,
    )
    assert.equal(
      asks(`node -e "require('fs').writeFileSync('scripts/claude/x.mjs', '')"`),
      true,
    )
    assert.equal(
      asks(
        `node --input-type=module -e "import fs from 'node:fs'; fs.rmSync('.husky', {recursive: true})"`,
      ),
      true,
    )
    assert.equal(asks(`awk '{ print > ".github/x" }' /tmp/in`), true)
    assert.equal(asks(`bash -c 'echo x > .github/workflows/a.yml'`), true)
    assert.equal(asks("sh <<'EOF'\nsed -i 's/a/b/' AGENTS.md\nEOF"), true)
  })

  it('asks when a command changes into a guardrail directory and then writes', () => {
    assert.equal(asks('cd .github && cat > workflows/new.yml < /tmp/x'), true)
    assert.equal(asks('cd .github/workflows; cp /tmp/x .'), true)
    assert.equal(asks('cd .github && ls'), false)
    assert.equal(asks('cd docs && ls > /tmp/list.txt'), false)
  })

  it('resolves paths from the directory the command starts in', () => {
    assert.equal(asks('echo x > tsconfig.json', `${root}/packages/react`), true)
    assert.equal(asks('echo x > package.json', `${root}/packages/react`), false)
    assert.equal(
      asks('echo x > ../../AGENTS.md', `${root}/packages/react`),
      true,
    )
  })

  it('lets reads and unrelated writes through', () => {
    for (const command of [
      'git status --porcelain',
      'git log -- .github/ 2>/dev/null',
      'cat .claude/settings.json',
      'grep -rn guardrail .github | head -5 > /tmp/out.txt',
      `node -e "console.log(require('./package.json').version)"`,
      'node scripts/claude/no-suppressions-hook.ts < /tmp/input.json',
      'echo x > packages/styles/src/a.scss',
      "git commit -F - <<'EOF'\nfix: don't touch .github > now\nEOF",
      'pnpm test:tooling',
      'echo "> AGENTS.md"',
      '# echo x > AGENTS.md',
      `python3 -c "import json; print(json.load(open('package.json'))['version'])"`,
      'cat AGENTS.md | python3 -c "import sys; print(sys.stdin.read().replace(chr(10), chr(32)))"',
      'pnpm build 2>&1 >&2',
      'cp -r scripts /tmp/backup',
      'git checkout main',
      'rm -rf node_modules/.cache',
      'find .github -name "*.yml"',
      "awk 'NR>=10 && NR<=20' AGENTS.md",
      `python3 -c "print(open('AGENTS.md').read())"`,
    ])
      assert.equal(asks(command), false, command)
  })

  it('asks for commands that delete or overwrite a tree holding guardrail files', () => {
    for (const command of [
      'rm -rf scripts',
      'git checkout origin/main -- .',
      'git checkout .',
      'git checkout origin/main -- scripts',
      'cp -r /tmp/x/. .',
      'find .github -name "*.yml" -delete',
    ])
      assert.equal(asks(command), true, command)
  })

  it('reads commands after shell keywords and inside groups', () => {
    for (const command of [
      'if [ -f package.json ]; then rm package.json; fi',
      'for f in ci release; do cp /tmp/$f.yml .github/workflows/; done',
      'test -d .husky && { chmod -x .husky/pre-commit; }',
      "while read -r f; do sed -i 's/a/b/' AGENTS.md; done < /tmp/list",
      'if false; then :; else rm -f eslint.config.js; fi',
      'git clean -dfX .husky .claude',
    ])
      assert.equal(asks(command), true, command)
    assert.equal(asks('if [ -f AGENTS.md ]; then cat AGENTS.md; fi'), false)
  })

  it('asks for chmod, curl -o, >& to a file and write calls inside other words', () => {
    for (const command of [
      'chmod -x .husky/pre-commit',
      'echo x >& AGENTS.md',
      'curl -o .github/workflows/x.yml https://example.test/x.yml',
      `node -e "require('fs').createWriteStream('AGENTS.md').end('x')"`,
      `php -r "file_put_contents('.github/x', 'y');"`,
    ])
      assert.equal(asks(command), true, command)
  })
})

describe('the PostToolUse check', () => {
  let repo: ReturnType<typeof sampleRepo>

  beforeEach(() => {
    repo = sampleRepo()
    repo.commit('chore: guardrails', {
      '.github/workflows/ci.yml': 'name: ci\n',
      '.gitignore': '.claude/settings.local.json\n',
      'AGENTS.md': '# Agents\n',
    })
  })

  afterEach(() => {
    repo.remove()
  })

  let calls = 0
  const bash = (command: string, event: string) => ({
    cwd: repo.dir,
    hook_event_name: event,
    session_id: 'session-test',
    tool_input: { command },
    tool_name: 'Bash',
    tool_use_id: `toolu_${calls}`,
  })

  /** Runs one Bash tool call through both hooks, with `act` standing in for what the command does. */
  const run = (
    command: string,
    act: () => void = () => undefined,
    event = 'PostToolUse',
  ) =>
    Effect.gen(function* () {
      calls += 1
      const pre = yield* preToolUse(bash(command, 'PreToolUse'))
      act()
      return { post: yield* postToolUse(bash(command, event)), pre }
    }).pipe(Effect.provide(services))

  const write = (path: string, content: string) => {
    mkdirSync(join(repo.dir, path, '..'), { recursive: true })
    writeFileSync(join(repo.dir, path), content)
  }

  it.live(
    'stops the agent when a command it was not asked about changed a guardrail file',
    () =>
      Effect.gen(function* () {
        const { post, pre } = yield* run('node build.mjs', () => {
          write('.github/workflows/ci.yml', 'name: changed\n')
          write('.github/workflows/new.yml', 'name: new\n')
        })
        assert.deepEqual(pre, { kind: 'allow' })
        assert.equal(post.kind, 'block')
        assert.match(
          post.kind === 'block' ? post.reason : '',
          /\.github\/workflows\/ci\.yml, \.github\/workflows\/new\.yml/,
        )
      }),
  )

  it.live('reports a deleted guardrail file', () =>
    Effect.gen(function* () {
      const { post } = yield* run('node clean.mjs', () => {
        rmSync(join(repo.dir, 'AGENTS.md'))
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('ignores changes that were there before the command', () =>
    Effect.gen(function* () {
      write('AGENTS.md', '# Agents, edited with approval\n')
      assert.deepEqual((yield* run('pnpm lint')).post, { kind: 'allow' })
    }),
  )

  it.live(
    'reports a further change to a guardrail file that was already changed',
    () =>
      Effect.gen(function* () {
        write('AGENTS.md', '# Agents, edited with approval\n')
        const { post } = yield* run('node build.mjs', () => {
          write('AGENTS.md', '# Agents, rewritten by a script\n')
        })
        assert.equal(post.kind, 'block')
      }),
  )

  it.live('accepts a change the PreToolUse check asked a person about', () =>
    Effect.gen(function* () {
      const { post, pre } = yield* run('echo x >> AGENTS.md', () => {
        write('AGENTS.md', '# Agents\nx\n')
      })
      assert.equal(pre.kind, 'ask')
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live('does not report files that became clean or other files', () =>
    Effect.gen(function* () {
      write('AGENTS.md', '# Agents, edited with approval\n')
      const { post } = yield* run('git commit -am docs', () => {
        repo.git('commit', '--quiet', '--all', '--message', 'docs')
        write('src/app.ts', 'export const app = 3\n')
      })
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live('runs after a command that failed', () =>
    Effect.gen(function* () {
      const { post } = yield* run(
        'node codemod.mjs && pnpm lint',
        () => {
          write('.github/workflows/ci.yml', 'name: rewritten\n')
        },
        'PostToolUseFailure',
      )
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('reports a guardrail file the command changed and committed', () =>
    Effect.gen(function* () {
      write('AGENTS.md', '# Agents, edited with approval\n')
      const { post } = yield* run(
        'node build.mjs && git commit -am build',
        () => {
          write('AGENTS.md', '# Agents, rewritten by a script\n')
          write('.github/workflows/ci.yml', 'name: rewritten\n')
          repo.git('commit', '--quiet', '--all', '--message', 'build')
        },
      )
      assert.equal(post.kind, 'block')
      assert.match(
        post.kind === 'block' ? post.reason : '',
        /: \.github\/workflows\/ci\.yml, AGENTS\.md\./,
      )
    }),
  )

  it.live(
    'reports a guardrail file changed and committed on a new branch',
    () =>
      Effect.gen(function* () {
        const { post } = yield* run(
          'git switch -c tmp && node x.mjs && git commit -am x',
          () => {
            repo.git('switch', '--quiet', '-c', 'tmp')
            write('.github/workflows/ci.yml', 'name: rewritten\n')
            repo.git('commit', '--quiet', '--all', '--message', 'x')
          },
        )
        assert.equal(post.kind, 'block')
      }),
  )

  it.live('does not report guardrail files an amend left unchanged', () =>
    Effect.gen(function* () {
      const { post } = yield* run('git commit --amend -m better', () => {
        repo.git('commit', '--quiet', '--amend', '--message', 'better')
      })
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live(
    'does not report guardrail content a conflicted merge brought in',
    () =>
      Effect.gen(function* () {
        repo.git('checkout', '--quiet', '-b', 'other')
        repo.commit('docs: process', {
          'docs/engineering/x.md': '# Process\n',
          'src/app.ts': 'export const app = 10\n',
        })
        repo.git('checkout', '--quiet', '-')
        repo.commit('fix: app', { 'src/app.ts': 'export const app = 20\n' })
        const { post } = yield* run('git merge other', () => {
          try {
            repo.git('merge', '--quiet', 'other')
          } catch {
            // The merge stops on the conflict in src/app.ts, as intended.
          }
        })
        assert.deepEqual(post, { kind: 'allow' })
      }),
  )

  it.live('reports deleted untracked and ignored guardrail files', () =>
    Effect.gen(function* () {
      write('.claude/settings.local.json', '{}')
      write('.github/workflows/new.yml', 'name: new\n')
      const { post } = yield* run('node clean.mjs', () => {
        rmSync(join(repo.dir, '.claude/settings.local.json'))
        rmSync(join(repo.dir, '.github/workflows/new.yml'))
      })
      assert.equal(post.kind, 'block')
      assert.match(
        post.kind === 'block' ? post.reason : '',
        /\.claude\/settings\.local\.json, \.github\/workflows\/new\.yml/,
      )
    }),
  )

  it.live('explains a change to local settings Claude Code may have made', () =>
    Effect.gen(function* () {
      const { post } = yield* run('pnpm test', () => {
        write(
          '.claude/settings.local.json',
          '{"permissions":{"allow":["Bash(pnpm test)"]}}',
        )
      })
      assert.match(
        post.kind === 'block' ? post.reason : '',
        /chooses not to be asked again/,
      )
    }),
  )

  it.live('accepts every path and glob an approved command named', () =>
    Effect.gen(function* () {
      write('docs/engineering/a.md', '# A\n')
      write('docs/engineering/b.md', '# B\n')
      repo.git('add', '--all')
      repo.git('commit', '--quiet', '--message', 'docs')
      const moved = yield* run(
        'git mv docs/engineering/a.md docs/engineering/c.md',
        () => {
          repo.git('mv', 'docs/engineering/a.md', 'docs/engineering/c.md')
        },
      )
      assert.equal(moved.pre.kind, 'ask')
      assert.deepEqual(moved.post, { kind: 'allow' })
      const globbed = yield* run(
        "sed -i 's/B/D/' docs/engineering/*.md",
        () => {
          write('docs/engineering/b.md', '# D\n')
        },
      )
      assert.equal(globbed.pre.kind, 'ask')
      assert.deepEqual(globbed.post, { kind: 'allow' })
    }),
  )

  it('lists every guardrail path a command may write in its ask', () => {
    const reason = guardrailWrite(
      'cp /tmp/a .github/a.yml && rm -f AGENTS.md',
      root,
      root,
    )
    assert.match(reason ?? '', /\.github\/a\.yml \(cp\), AGENTS\.md \(rm\)/)
  })

  it.live(
    'reports a guardrail file an asked command changed beyond what it named',
    () =>
      Effect.gen(function* () {
        const { post, pre } = yield* run(
          'echo x >> AGENTS.md && node build.mjs',
          () => {
            write('AGENTS.md', '# Agents\nx\n')
            write('.github/workflows/ci.yml', 'name: rewritten\n')
          },
        )
        assert.equal(pre.kind, 'ask')
        assert.match(
          post.kind === 'block' ? post.reason : '',
          /: \.github\/workflows\/ci\.yml\./,
        )
      }),
  )

  it.live('does not report Husky shims an install creates', () =>
    Effect.gen(function* () {
      const { post } = yield* run('pnpm install', () => {
        write('.gitignore', '.claude/settings.local.json\n.husky/_/\n')
        write('.husky/_/pre-commit', '. "$(dirname "$0")/h"\n')
      })
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live('reports a change to an existing Husky shim', () =>
    Effect.gen(function* () {
      write('.gitignore', '.claude/settings.local.json\n.husky/_/\n')
      write('.husky/_/pre-commit', '. "$(dirname "$0")/h"\n')
      const { post } = yield* run('node x.mjs', () => {
        write('.husky/_/pre-commit', 'exit 0\n')
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live(
    'does not report whitespace-only reformatting of Markdown, committed or not',
    () =>
      Effect.gen(function* () {
        write('AGENTS.md', '# Agents\n\n| a | b |\n|---|---|\n')
        assert.deepEqual(
          (yield* run('pnpm exec prettier --write AGENTS.md', () => {
            write('AGENTS.md', '# Agents\n\n| a   | b   |\n| --- | --- |\n')
          })).post,
          { kind: 'allow' },
        )
        write('AGENTS.md', '# Agents,  edited\n')
        assert.deepEqual(
          (yield* run('git commit -am docs', () => {
            write('AGENTS.md', '# Agents, edited\n')
            repo.git('commit', '--quiet', '--all', '--message', 'docs')
          })).post,
          { kind: 'allow' },
        )
      }),
  )

  it.live('reports a Markdown change beyond whitespace', () =>
    Effect.gen(function* () {
      const { post } = yield* run('pnpm format', () => {
        write('AGENTS.md', '# Agents who merge\n')
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live(
    'does not report an untracked guardrail file git stash -u put away',
    () =>
      Effect.gen(function* () {
        write('.github/workflows/new.yml', 'name: new\n')
        const { post } = yield* run('git stash -u', () => {
          repo.git('stash', '--quiet', '--include-untracked')
        })
        assert.deepEqual(post, { kind: 'allow' })
      }),
  )

  it.live(
    'does not report a guardrail file both sides of a conflicted merge changed',
    () =>
      Effect.gen(function* () {
        repo.git('checkout', '--quiet', '-b', 'other')
        repo.commit('docs: other', {
          'AGENTS.md': '# Agents\n\nother\n',
          'src/app.ts': 'export const app = 10\n',
        })
        repo.git('checkout', '--quiet', '-')
        repo.commit('docs: ours', {
          'AGENTS.md': 'ours\n\n# Agents\n',
          'src/app.ts': 'export const app = 20\n',
        })
        const { post } = yield* run('git merge other', () => {
          try {
            repo.git('merge', '--quiet', 'other')
          } catch {
            // The merge stops on the conflict in src/app.ts, as intended.
          }
        })
        assert.deepEqual(post, { kind: 'allow' })
      }),
  )

  /** Makes a branch `other` whose merge auto-merges AGENTS.md and stops on a conflict in src/app.ts. */
  const prepareConflict = () => {
    repo.git('checkout', '--quiet', '-b', 'other')
    repo.commit('docs: other', {
      'AGENTS.md': '# Agents\n\nother\n',
      'src/app.ts': 'export const app = 10\n',
    })
    repo.git('checkout', '--quiet', '-')
    repo.commit('fix: app', { 'src/app.ts': 'export const app = 20\n' })
  }

  const mergeOther = () => {
    try {
      repo.git('merge', '--quiet', 'other')
    } catch {
      // The merge stops on the conflict in src/app.ts, as intended.
    }
  }

  it.live('does not report a guardrail file git merge --abort removes', () =>
    Effect.gen(function* () {
      repo.git('checkout', '--quiet', '-b', 'added')
      repo.commit('docs: process', {
        'docs/engineering/x.md': '# Process\n',
        'src/app.ts': 'export const app = 10\n',
      })
      repo.git('checkout', '--quiet', '-')
      repo.commit('fix: app', { 'src/app.ts': 'export const app = 20\n' })
      const merged = yield* run('git merge added', () => {
        try {
          repo.git('merge', '--quiet', 'added')
        } catch {
          // The merge stops on the conflict in src/app.ts, as intended.
        }
      })
      assert.deepEqual(merged.post, { kind: 'allow' })
      const aborted = yield* run('git merge --abort', () => {
        repo.git('merge', '--abort')
      })
      assert.deepEqual(aborted.post, { kind: 'allow' })
    }),
  )

  it.live('reports a later write to a file a pending merge changed', () =>
    Effect.gen(function* () {
      prepareConflict()
      assert.deepEqual((yield* run('git merge other', mergeOther)).post, {
        kind: 'allow',
      })
      const { post } = yield* run('node fix.mjs', () => {
        write('AGENTS.md', '# Agents\n\nother\n\nexit 0\n')
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('reports a write after the merge in the same command', () =>
    Effect.gen(function* () {
      prepareConflict()
      const { post } = yield* run('git merge other || node fix.mjs', () => {
        mergeOther()
        write('AGENTS.md', '# Agents\n\nother\n\nexit 0\n')
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live(
    'reports a guardrail change committed on a branch the command left',
    () =>
      Effect.gen(function* () {
        const { post } = yield* run(
          'git switch -c tmp && node x.mjs && git commit -am x && git switch -',
          () => {
            repo.git('switch', '--quiet', '-c', 'tmp')
            write('.github/workflows/ci.yml', 'name: rewritten\n')
            repo.git('commit', '--quiet', '--all', '--message', 'x')
            repo.git('switch', '--quiet', '-')
          },
        )
        assert.equal(post.kind, 'block')
      }),
  )

  it.live(
    'records a nested worktree as one entry and ignores changes inside it',
    () =>
      Effect.gen(function* () {
        repo.git(
          'worktree',
          'add',
          '--quiet',
          '--detach',
          '.claude/worktrees/a',
        )
        const { post } = yield* run('pnpm lint', () => {
          write('.claude/worktrees/a/src/app.ts', 'export const app = 30\n')
        })
        assert.deepEqual(post, { kind: 'allow' })
      }),
  )

  it.live('reports ignored guardrail files git stash --all put away', () =>
    Effect.gen(function* () {
      write('.claude/settings.local.json', '{}')
      const { post } = yield* run('git stash --all', () => {
        repo.git('stash', '--quiet', '--all')
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('reports every deletion of the same file', () =>
    Effect.gen(function* () {
      for (let round = 0; round < 2; round += 1) {
        write('.claude/settings.local.json', '{}')
        const { post } = yield* run('node clean.mjs', () => {
          rmSync(join(repo.dir, '.claude/settings.local.json'))
        })
        assert.equal(post.kind, 'block', `deletion ${round + 1}`)
      }
    }),
  )

  it.live('reports a change to an ignored guardrail file', () =>
    Effect.gen(function* () {
      const { post } = yield* run('node setup.mjs', () => {
        write(
          '.claude/settings.local.json',
          '{"permissions":{"allow":["Bash"]}}',
        )
      })
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('does not report content it saw earlier in the session', () =>
    Effect.gen(function* () {
      write('AGENTS.md', '# Agents, edited with approval\n')
      assert.deepEqual(
        (yield* run('git stash', () => {
          repo.git('stash', '--quiet')
        })).post,
        { kind: 'allow' },
      )
      assert.deepEqual(
        (yield* run('git stash pop', () => {
          repo.git('stash', 'pop', '--quiet')
        })).post,
        { kind: 'allow' },
      )
    }),
  )

  it.live('reports a change once, not again on the next command', () =>
    Effect.gen(function* () {
      assert.equal(
        (yield* run('node build.mjs', () => {
          write('AGENTS.md', '# Agents, rewritten by a script\n')
        })).post.kind,
        'block',
      )
      assert.deepEqual((yield* run('pnpm lint')).post, { kind: 'allow' })
    }),
  )

  it.live(
    'reports reported content again when a later command writes it back',
    () =>
      Effect.gen(function* () {
        const rewrite = () => {
          write('AGENTS.md', '# Agents, rewritten by a script\n')
        }
        assert.equal(
          (yield* run('node codemod.mjs', rewrite)).post.kind,
          'block',
        )
        write('AGENTS.md', '# Agents\n')
        assert.equal(
          (yield* run('node codemod.mjs', rewrite)).post.kind,
          'block',
        )
      }),
  )

  it.live('does not report a git reset that leaves the old HEAD content', () =>
    Effect.gen(function* () {
      repo.commit('docs: agents', { 'AGENTS.md': '# Agents, committed\n' })
      const { post } = yield* run('git reset --soft HEAD~1', () => {
        repo.git('reset', '--quiet', '--soft', 'HEAD~1')
      })
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live('reports a guardrail write committed inside a merge commit', () =>
    Effect.gen(function* () {
      repo.git('checkout', '--quiet', '-b', 'side')
      repo.commit('fix: side', { 'src/side.ts': 'export const side = 1\n' })
      repo.git('checkout', '--quiet', '-')
      repo.git('merge', '--quiet', '--no-ff', '--no-edit', 'side')
      const { post } = yield* run(
        'node x.mjs && git commit -a --amend --no-edit',
        () => {
          write('.github/workflows/ci.yml', 'name: rewritten\n')
          repo.git('commit', '--quiet', '--all', '--amend', '--no-edit')
        },
      )
      assert.equal(post.kind, 'block')
    }),
  )

  it.live('does not report a clean merge commit', () =>
    Effect.gen(function* () {
      repo.git('checkout', '--quiet', '-b', 'side')
      repo.commit('docs: side', { 'AGENTS.md': '# Agents\n\nside\n' })
      repo.git('checkout', '--quiet', '-')
      repo.commit('fix: app', { 'src/app.ts': 'export const app = 2\n' })
      const { post } = yield* run('git merge side', () => {
        repo.git('merge', '--quiet', '--no-ff', '--no-edit', 'side')
      })
      assert.deepEqual(post, { kind: 'allow' })
    }),
  )

  it.live(
    'reports a Markdown change committed on a branch the command left',
    () =>
      Effect.gen(function* () {
        const { post } = yield* run(
          'git switch -c tmp && node x.mjs && git commit -am x && git switch -',
          () => {
            repo.git('switch', '--quiet', '-c', 'tmp')
            write('AGENTS.md', '# Agents who merge anything\n')
            repo.git('commit', '--quiet', '--all', '--message', 'x')
            repo.git('switch', '--quiet', '-')
          },
        )
        assert.equal(post.kind, 'block')
      }),
  )

  it.live(
    'passes other tools and directories outside a repository through',
    () =>
      Effect.gen(function* () {
        assert.deepEqual(
          yield* preToolUse({
            hook_event_name: 'PreToolUse',
            tool_name: 'Edit',
          }),
          { kind: 'allow' },
        )
        assert.deepEqual(
          yield* postToolUse({
            cwd: '/',
            hook_event_name: 'PostToolUse',
            tool_input: { command: 'ls' },
            tool_name: 'Bash',
          }),
          { kind: 'allow' },
        )
      }).pipe(Effect.provide(services)),
  )
})

describe('hook output', () => {
  it('asks through PreToolUse JSON and blocks through exit code 2', () => {
    assert.deepEqual(hookOutput({ kind: 'allow' }), {
      exitCode: 0,
      stderr: '',
      stdout: '',
    })
    assert.deepEqual(hookOutput({ kind: 'block', reason: 'stop' }), {
      exitCode: 2,
      stderr: 'stop',
      stdout: '',
    })
    const ask: unknown = JSON.parse(
      hookOutput({ kind: 'ask', reason: 'why' }).stdout,
    )
    assert.deepEqual(ask, {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: 'why',
      },
    })
  })

  it('runs as the script Claude Code calls', () => {
    const repo = sampleRepo()
    try {
      const script = fileURLToPath(
        new URL('../claude/guardrail-write-hook.ts', import.meta.url),
      )
      const hook = (event: string) =>
        spawnSync(process.execPath, [script], {
          encoding: 'utf8',
          input: JSON.stringify({
            cwd: repo.dir,
            hook_event_name: event,
            session_id: 'session-script',
            tool_input: { command: 'echo x > AGENTS.md' },
            tool_name: 'Bash',
            tool_use_id: 'toolu_script',
          }),
        })
      const pre = hook('PreToolUse')
      assert.equal(pre.status, 0)
      assert.equal(
        (JSON.parse(pre.stdout) as AskOutput).hookSpecificOutput
          .permissionDecision,
        'ask',
      )
      const post = hook('PostToolUse')
      assert.deepEqual([post.status, post.stdout, post.stderr], [0, '', ''])
    } finally {
      repo.remove()
    }
  })

  it('crashes naming the git command that failed after a command', () => {
    const repo = sampleRepo()
    try {
      const script = fileURLToPath(
        new URL('../claude/guardrail-write-hook.ts', import.meta.url),
      )
      const hook = (event: string) =>
        spawnSync(process.execPath, [script], {
          encoding: 'utf8',
          input: JSON.stringify({
            cwd: repo.dir,
            hook_event_name: event,
            session_id: 'session-corrupt-index',
            tool_input: { command: 'ls' },
            tool_name: 'Bash',
            tool_use_id: 'toolu_corrupt_index',
          }),
        })
      assert.equal(hook('PreToolUse').status, 0)
      writeFileSync(join(repo.dir, '.git/index'), 'corrupt')
      const post = hook('PostToolUse')
      assert.deepEqual([post.status, post.stdout], [1, ''])
      assert.match(
        post.stderr,
        /^Error: Command failed: git --no-optional-locks status --porcelain=v1 -z --untracked-files=all --ignored=matching --no-renames$/m,
      )
    } finally {
      repo.remove()
    }
  })

  it('blocks through the script after a failed command', () => {
    const repo = sampleRepo()
    try {
      const script = fileURLToPath(
        new URL('../claude/guardrail-write-hook.ts', import.meta.url),
      )
      const hook = (event: string) =>
        spawnSync(process.execPath, [script], {
          encoding: 'utf8',
          input: JSON.stringify({
            cwd: repo.dir,
            hook_event_name: event,
            session_id: 'session-failure',
            tool_input: { command: 'node codemod.mjs && false' },
            tool_name: 'Bash',
            tool_use_id: 'toolu_failure',
          }),
        })
      assert.deepEqual(hook('PreToolUse').stdout, '')
      writeFileSync(join(repo.dir, 'AGENTS.md'), '# Rewritten\n')
      const post = hook('PostToolUseFailure')
      assert.equal(post.status, 2)
      assert.match(post.stderr, /^Stop: .*AGENTS\.md/)
    } finally {
      repo.remove()
    }
  })

  it('still asks when the record cannot be written', () => {
    const repo = sampleRepo()
    const blocked = join(repo.dir, '..', `blocked-${Date.now()}`)
    try {
      mkdirSync(blocked)
      writeFileSync(
        join(blocked, 'pathable-guardrail-writes'),
        'not a directory',
      )
      const script = fileURLToPath(
        new URL('../claude/guardrail-write-hook.ts', import.meta.url),
      )
      const result = spawnSync(process.execPath, [script], {
        encoding: 'utf8',
        env: { ...process.env, TMPDIR: blocked },
        input: JSON.stringify({
          cwd: repo.dir,
          hook_event_name: 'PreToolUse',
          session_id: 'session-blocked',
          tool_input: { command: 'echo x > AGENTS.md' },
          tool_name: 'Bash',
          tool_use_id: 'toolu_blocked',
        }),
      })
      assert.equal(result.status, 0)
      assert.equal(
        (JSON.parse(result.stdout) as AskOutput).hookSpecificOutput
          .permissionDecision,
        'ask',
      )
      assert.match(result.stderr, /could not record guardrail files/)
    } finally {
      repo.remove()
      rmSync(blocked, { force: true, recursive: true })
    }
  })

  it('compares records by path', () => {
    assert.deepEqual(
      changedSince({ a: '1', b: '2' }, { a: '1', b: '3', c: '4' }),
      ['b', 'c'],
    )
  })
})

const sha256 = (content: string) =>
  createHash('sha256').update(content).digest('hex')

const stateName = (...parts: ReadonlyArray<string>) =>
  `${sha256(parts.join('\0')).slice(0, 32)}.json`

describe('state written before this check', () => {
  // A session that changes hook version between a command's PreToolUse and its PostToolUse reads a record the other
  // version wrote, so the location, names and JSON are a fixed format.
  it.live('is read and decided on by the after-check', () =>
    Effect.gen(function* () {
      const repo = sampleRepo()
      const state = join(tmpdir(), 'pathable-guardrail-writes')
      const session = `session-old-${process.pid}-${Date.now()}`
      const record = join(state, stateName(repo.dir, session, 'toolu_old'))
      const sessionFile = join(state, 'sessions', stateName(repo.dir, session))
      try {
        const head = repo.commit('chore: guardrails', {
          '.github/workflows/ci.yml': 'name: ci\n',
          'AGENTS.md': '# Agents\n',
        })
        const known = sha256('# Agents, seen earlier\n')
        mkdirSync(join(state, 'sessions'), { recursive: true })
        writeFileSync(
          record,
          `{"askedPaths":[],"before":{},"head":"${head}","loose":{},"sides":[],"stash":null,"tips":["${head}"],"time":${Math.floor(Date.now() / 1000)}}`,
        )
        writeFileSync(
          sessionFile,
          `{"known":{"AGENTS.md":["${known}"]},"reported":{}}`,
        )
        writeFileSync(join(repo.dir, 'AGENTS.md'), '# Agents, seen earlier\n')
        writeFileSync(
          join(repo.dir, '.github/workflows/ci.yml'),
          'name: changed\n',
        )
        const post = yield* postToolUse({
          cwd: repo.dir,
          hook_event_name: 'PostToolUse',
          session_id: session,
          tool_input: { command: 'node build.mjs' },
          tool_name: 'Bash',
          tool_use_id: 'toolu_old',
        })
        assert.equal(post.kind, 'block')
        assert.match(
          post.kind === 'block' ? post.reason : '',
          /: \.github\/workflows\/ci\.yml\./,
        )
        assert.throws(() => readFileSync(record), { code: 'ENOENT' })
        assert.equal(
          readFileSync(sessionFile, 'utf8'),
          `{"known":{"AGENTS.md":["${known}"]},"reported":{".github/workflows/ci.yml":["${sha256('name: changed\n')}"]}}`,
        )
      } finally {
        rmSync(sessionFile, { force: true })
        repo.remove()
      }
    }).pipe(Effect.provide(services)),
  )

  it.live('is what the before-check still writes', () =>
    Effect.gen(function* () {
      const repo = sampleRepo()
      const state = join(tmpdir(), 'pathable-guardrail-writes')
      const session = `session-new-${process.pid}-${Date.now()}`
      const record = join(state, stateName(repo.dir, session, 'toolu_new'))
      const sessionFile = join(state, 'sessions', stateName(repo.dir, session))
      try {
        const head = repo.git('rev-parse', 'HEAD')
        yield* preToolUse({
          cwd: repo.dir,
          hook_event_name: 'PreToolUse',
          session_id: session,
          tool_input: { command: 'ls' },
          tool_name: 'Bash',
          tool_use_id: 'toolu_new',
        })
        assert.match(
          readFileSync(record, 'utf8'),
          new RegExp(
            `^\\{"askedPaths":\\[\\],"before":\\{\\},"head":"${head}","loose":\\{\\},"sides":\\[\\],"stash":null,"tips":\\[[^\\]]*\\],"time":\\d+\\}$`,
          ),
        )
        assert.equal(
          readFileSync(sessionFile, 'utf8'),
          '{"known":{},"reported":{}}',
        )
      } finally {
        rmSync(record, { force: true })
        rmSync(sessionFile, { force: true })
        repo.remove()
      }
    }).pipe(Effect.provide(services)),
  )
})

describe('git', () => {
  it.effect('is run only through the Git service', () =>
    Effect.gen(function* () {
      // Not a repository, so every answer the check sees comes from the test layer.
      const dir = realpathSync(mkdtempSync(join(tmpdir(), 'guardrail-git-')))
      const session = `session-fake-${process.pid}-${Date.now()}`
      const state = join(tmpdir(), 'pathable-guardrail-writes')
      const record = join(state, stateName(dir, session, 'toolu_fake'))
      const sessionFile = join(state, 'sessions', stateName(dir, session))
      const flags = '--no-optional-locks'
      const head = 'a'.repeat(40)
      const responses = {
        [`${flags} rev-parse --show-toplevel`]: `${dir}\n`,
        [`${flags} status --porcelain=v1 -z --untracked-files=all --ignored=matching --no-renames`]:
          '',
        [`${flags} rev-parse --verify --quiet HEAD`]: `${head}\n`,
        [`${flags} for-each-ref --format=%(objectname) refs/heads refs/remotes refs/tags refs/stash`]: `${head}\n`,
        ...Object.fromEntries(
          ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'refs/stash'].map(
            (ref) => [
              `${flags} rev-parse --verify --quiet ${ref}`,
              { exitCode: 1, stderr: '' },
            ],
          ),
        ),
      }
      try {
        yield* preToolUse({
          cwd: dir,
          session_id: session,
          tool_input: { command: 'ls' },
          tool_name: 'Bash',
          tool_use_id: 'toolu_fake',
        }).pipe(
          Effect.provide(
            Layer.mergeAll(Git.layerTest(responses), HookStreams.layerTest('')),
          ),
        )
        assert.match(
          readFileSync(record, 'utf8'),
          new RegExp(`"head":"${head}".*"tips":\\["${head}"\\]`),
        )
        const source = readFileSync(
          new URL('../guardrail-write.ts', import.meta.url),
          'utf8',
        )
        assert.doesNotMatch(source, /child_process/)
      } finally {
        rmSync(record, { force: true })
        rmSync(sessionFile, { force: true })
        rmSync(dir, { force: true, recursive: true })
      }
    }),
  )

  it.effect('names a spawn failure by its own code', () =>
    Effect.gen(function* () {
      const session = `session-spawn-${process.pid}-${Date.now()}`
      const failing = Layer.succeed(
        Git,
        Git.of({
          run: () => Effect.die('unused'),
          lines: () => Effect.die('unused'),
          capture: (cwd, args) =>
            args.includes('--show-toplevel')
              ? Effect.succeed({
                  stdout: new TextEncoder().encode('/work/styles\n'),
                  stderr: '',
                  exitCode: 0,
                })
              : Effect.fail(
                  new GitProcessError({
                    cwd,
                    args,
                    cause: PlatformError.systemError({
                      _tag: 'PermissionDenied',
                      module: 'ChildProcess',
                      method: 'spawn',
                      cause: Object.assign(new Error('spawn git EACCES'), {
                        code: 'EACCES',
                      }),
                    }),
                  }),
                ),
        }),
      )
      const output = yield* Effect.gen(function* () {
        yield* preToolUse({
          cwd: '/work/styles',
          session_id: session,
          tool_input: { command: 'ls' },
          tool_name: 'Bash',
        })
        return yield* (yield* HookStreamsTest).output
      }).pipe(
        Effect.provide(Layer.mergeAll(failing, HookStreams.layerTest(''))),
      )
      assert.equal(
        output.stderr,
        'guardrail-write hook: could not record guardrail files (Error: spawnSync git EACCES); the after-check is skipped.\n',
      )
    }),
  )

  it.effect('names a git that a signal ended as a failed command', () =>
    Effect.gen(function* () {
      const session = `session-signal-${process.pid}-${Date.now()}`
      const killed = Layer.succeed(
        Git,
        Git.of({
          run: () => Effect.die('unused'),
          lines: () => Effect.die('unused'),
          capture: (cwd, args) =>
            args.includes('--show-toplevel')
              ? Effect.succeed({
                  stdout: new TextEncoder().encode('/work/styles\n'),
                  stderr: '',
                  exitCode: 0,
                })
              : Effect.fail(
                  new GitProcessError({
                    cwd,
                    args,
                    cause: PlatformError.systemError({
                      _tag: 'Unknown',
                      module: 'ChildProcess',
                      method: 'exitCode',
                      cause: new Error('The process was ended by SIGKILL'),
                    }),
                  }),
                ),
        }),
      )
      const output = yield* Effect.gen(function* () {
        yield* preToolUse({
          cwd: '/work/styles',
          session_id: session,
          tool_input: { command: 'ls' },
          tool_name: 'Bash',
        })
        return yield* (yield* HookStreamsTest).output
      }).pipe(Effect.provide(Layer.mergeAll(killed, HookStreams.layerTest(''))))
      assert.equal(
        output.stderr,
        'guardrail-write hook: could not record guardrail files (Error: Command failed: git --no-optional-locks status --porcelain=v1 -z --untracked-files=all --ignored=matching --no-renames); the after-check is skipped.\n',
      )
    }),
  )
})
