import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const isBuild = process.env.STORYBOOK_BUILD === 'true'

export default {
  framework: '@storybook/html-vite',
  stories: [
    // Component pages and one story per HTML fixture, written by
    // scripts/component-docs before every run (the `generate` script).
    '../generated/*.mdx',
    '../generated/*.stories.ts',
    // A React-only page's stories mount its JSX examples live.
    '../generated/*.stories.tsx',
    // The behaviour harness's React conformance targets load these.
    '../conformance/*.stories.tsx',
  ],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  docs: { autodocs: true },
  async viteFinal(config, { configType }) {
    if (configType === 'PRODUCTION' && isBuild) {
      config.base = '/styles/'
    }

    // Configure Sass load paths so @use 'uswds-core' resolves correctly
    config.css = config.css || {}
    config.css.preprocessorOptions = config.css.preprocessorOptions || {}
    config.css.preprocessorOptions.scss = {
      api: 'modern-compiler',
      loadPaths: [
        path.resolve(
          __dirname,
          '../../../packages/styles/node_modules/@uswds/uswds/packages',
        ),
      ],
    }

    return config
  },
}
