/**
 * Bundler smoke check: installs the packed @pathableai/react and
 * @pathableai/styles tarballs into a temporary application, builds two entry
 * points with Vite and webpack in production mode, and inspects the emitted
 * CSS. See docs/testing/bundler-smoke.md.
 */
import { execFileSync } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import MiniCssExtractPlugin from 'mini-css-extract-plugin'
import postcss from 'postcss'
import { build as viteBuild } from 'vite'
import webpack from 'webpack'

const here = dirname(fileURLToPath(import.meta.url))

export const textInputFiles = [
  'base.css',
  'utilities.css',
  'shared-form-control.css',
  'shared-form-control-box.css',
  'shared-input.css',
  'input.css',
  'input-prefix-suffix.css',
  'textarea.css',
  'label.css',
  'hint.css',
  'error-message.css',
  'form-group.css',
]
const nonComponentFiles = new Set(['base.css', 'utilities.css'])
const bundlers = ['vite', 'webpack']
const variants = ['text-input', 'empty']

async function workspaceVersion(dependency) {
  const manifest = JSON.parse(
    await readFile(
      createRequire(import.meta.url).resolve('@pathableai/react/package.json'),
      'utf8',
    ),
  )
  return manifest.devDependencies[dependency]
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' })
}

/** Creates a temporary application that installs both tarballs. */
async function createApp({ reactTarball, stylesTarball }) {
  const app = await mkdtemp(join(tmpdir(), 'bundler-smoke-app-'))
  await cp(join(here, 'src'), join(app, 'src'), { recursive: true })
  await writeFile(
    join(app, 'index.html'),
    '<!doctype html><html lang="en"><body><div id="root"></div></body></html>\n',
  )
  await writeFile(
    join(app, 'package.json'),
    JSON.stringify(
      {
        name: 'bundler-smoke-app',
        private: true,
        type: 'module',
        dependencies: {
          '@pathableai/react': `file:${reactTarball}`,
          '@pathableai/styles': `file:${stylesTarball}`,
          react: await workspaceVersion('react'),
          'react-dom': await workspaceVersion('react-dom'),
        },
      },
      null,
      2,
    ),
  )
  // The packed React manifest depends on @pathableai/styles by version range;
  // force it to the packed styles tarball.
  await writeFile(
    join(app, 'pnpm-workspace.yaml'),
    `packages: []\noverrides:\n  '@pathableai/styles': ${JSON.stringify(`file:${stylesTarball}`)}\n`,
  )
  try {
    run('pnpm', ['install', '--ignore-scripts', '--prefer-offline'], app)
  } catch (error) {
    await rm(app, { recursive: true, force: true })
    throw error
  }
  return app
}

function normalise(text) {
  return text.replace(/\s+/gu, ' ').trim()
}

/** Rule keys of a stylesheet: at-rule context chain plus the selector. */
function ruleKeys(css) {
  const keys = new Set()
  postcss.parse(css).walkRules((rule) => {
    const chain = []
    for (
      let parent = rule.parent;
      parent?.type === 'atrule';
      parent = parent.parent
    ) {
      chain.unshift(`@${parent.name} ${normalise(parent.params)}`)
    }
    keys.add([...chain, normalise(rule.selector)].join(' | '))
  })
  return keys
}

/** Maps each manifest module file to the rule keys only that file has. */
async function uniqueKeysByFile(app) {
  const cssDir = join(app, 'node_modules/@pathableai/styles/dist/css')
  const manifest = JSON.parse(
    await readFile(join(cssDir, 'manifest.json'), 'utf8'),
  )
  const all = new Map()
  for (const { file } of manifest.modules) {
    all.set(file, ruleKeys(await readFile(join(cssDir, file), 'utf8')))
  }
  const unique = new Map()
  for (const [file, keys] of all) {
    const others = new Set()
    for (const [other, otherKeys] of all) {
      if (other !== file) for (const key of otherKeys) others.add(key)
    }
    unique.set(
      file,
      [...keys].filter((key) => !others.has(key)),
    )
  }
  return unique
}

async function readCss(directory) {
  const names = (await readdir(directory, { recursive: true })).filter((name) =>
    name.endsWith('.css'),
  )
  const parts = await Promise.all(
    names.map((name) => readFile(join(directory, name), 'utf8')),
  )
  return parts.join('\n')
}

async function buildVite(app, variant, outDir) {
  const ids = []
  await viteBuild({
    root: app,
    configFile: false,
    logLevel: 'silent',
    mode: 'production',
    build: {
      outDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      cssMinify: false,
      minify: false,
      rollupOptions: {
        input: join(app, 'src', `${variant}.js`),
        plugins: [
          {
            name: 'collect-module-ids',
            buildEnd() {
              ids.push(...this.getModuleIds())
            },
          },
        ],
      },
    },
  })
  return ids
}

function buildWebpack(app, variant, outDir) {
  const loaders = join(here, 'node_modules')
  const config = {
    mode: 'production',
    context: app,
    entry: `./src/${variant}.js`,
    output: { path: outDir },
    plugins: [new MiniCssExtractPlugin()],
    resolveLoader: { modules: [loaders] },
    module: {
      rules: [
        { test: /\.css$/u, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
        {
          test: /\.(woff2?|ttf|eot|svg|png|jpe?g|gif)$/u,
          type: 'asset/resource',
        },
      ],
    },
  }
  return new Promise((resolveBuild, reject) => {
    webpack(config, (error, stats) => {
      if (error) return reject(error)
      if (stats.hasErrors()) {
        return reject(new Error(stats.toString({ all: false, errors: true })))
      }
      const ids = []
      for (const module of stats.compilation.modules) {
        for (const inner of module.modules ?? [module]) {
          const id = inner.nameForCondition?.() ?? inner.identifier()
          ids.push(id.split('!').pop())
        }
      }
      return resolveBuild(ids)
    })
  })
}

function presence(css, unique) {
  const keys = ruleKeys(css)
  const found = unique.filter((key) => keys.has(key)).length
  if (found === unique.length) return 'present'
  return found === 0 ? 'absent' : 'partial'
}

/**
 * Builds the app with both bundlers and returns every failure as a sentence.
 * An empty list means the check passed.
 */
export async function checkTarballs(tarballs) {
  const failures = []
  const app = await createApp(tarballs)
  try {
    const realApp = await realpath(app)
    const unique = await uniqueKeysByFile(app)
    for (const file of [...textInputFiles]) {
      if (!unique.has(file)) {
        failures.push(
          `Expected module file ${file} is not in the styles manifest`,
        )
      } else if (unique.get(file).length === 0) {
        failures.push(`${file} cannot be identified: it has no rule of its own`)
      }
    }
    if (failures.length > 0) return failures

    for (const bundler of bundlers) {
      for (const variant of variants) {
        const label = `${bundler} ${variant}`
        const outDir = join(app, 'out', `${bundler}-${variant}`)
        let ids
        try {
          await mkdir(outDir, { recursive: true })
          ids = await (bundler === 'vite' ? buildVite : buildWebpack)(
            app,
            variant,
            outDir,
          )
        } catch (error) {
          failures.push(
            `${label}: build failed: ${String(error.message ?? error).split('\n')[0]}`,
          )
          continue
        }
        const css = await readCss(outDir)
        const present = []
        for (const [file, keys] of unique) {
          const state = presence(css, keys)
          if (state === 'partial') {
            failures.push(
              `${label}: ${file} is only partly present in the emitted CSS`,
            )
          } else if (state === 'present') {
            present.push(file)
          }
        }
        if (variant === 'text-input') {
          const expected = new Set(textInputFiles)
          for (const file of textInputFiles) {
            if (!present.includes(file))
              failures.push(`${label}: ${file} is missing from the emitted CSS`)
          }
          for (const file of present) {
            if (!expected.has(file))
              failures.push(
                `${label}: ${file} ships but Text input does not use it`,
              )
          }
          const owned = ids.filter((id) =>
            /[\\/]@pathableai[\\/](react|styles)[\\/]/u.test(id),
          )
          if (
            !owned.some(
              (id) =>
                id.endsWith(`@pathableai${sep}react${sep}styles.css`) ||
                id.endsWith('@pathableai/react/styles.css'),
            )
          ) {
            failures.push(
              `${label}: the root stylesheet @pathableai/react/styles.css did not resolve`,
            )
          }
          for (const id of owned) {
            if (!id.startsWith(realApp + sep)) {
              failures.push(
                `${label}: ${id} resolved outside the packed install`,
              )
            }
          }
        } else {
          for (const file of present) {
            if (!nonComponentFiles.has(file)) {
              failures.push(
                `${label}: component file ${file} ships although nothing is imported`,
              )
            }
          }
        }
      }
    }
  } finally {
    await rm(app, { recursive: true, force: true })
  }
  return failures
}
