import type { StorybookConfig } from '@storybook/nextjs';

const config: StorybookConfig = {
  stories: ['../src/design-system/**/*.mdx', '../src/design-system/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-a11y', '@storybook/addon-themes'],
  framework: { name: '@storybook/nextjs', options: {} },
  docs: { defaultName: 'Docs' },
  core: { disableTelemetry: true },
  webpackFinal: async (config) => {
    // @storybook/nextjs compiles with Next's bundled webpack (5.90 in Next 14.2.0), but builds
    // DefinePlugin/ProvidePlugin from the newer standalone `webpack` package. The newer
    // DefinePlugin taps a parser hook 5.90 lacks and the build fails with
    // "Cannot read properties of undefined (reading 'tap')". Rebuild those plugins with
    // Next's own classes. Safe to remove after upgrading Next.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nextWebpack = require('next/dist/compiled/webpack/webpack');
    nextWebpack.init?.();
    const { DefinePlugin, ProvidePlugin } = nextWebpack.webpack;
    config.plugins = (config.plugins ?? []).map((p) => {
      const name = p?.constructor?.name;
      if (name === 'DefinePlugin' && !(p instanceof DefinePlugin)) return new DefinePlugin((p as unknown as { definitions: Record<string, unknown> }).definitions);
      if (name === 'ProvidePlugin' && !(p instanceof ProvidePlugin)) return new ProvidePlugin((p as unknown as { definitions: Record<string, string> }).definitions);
      return p;
    });
    return config;
  },
};

export default config;
