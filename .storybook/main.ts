import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/docs/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  // GitHub Pages serves this repo's Storybook from a sub-path:
  //   https://makenna-avakian.github.io/design-system/
  // Storybook's static build uses relative asset URLs, so it works under that
  // sub-path without changes. If you ever host it somewhere that needs an
  // absolute base, set STORYBOOK_BASE_PATH (e.g. "/design-system/") at build time.
  async viteFinal(viteConfig) {
    const base = process.env.STORYBOOK_BASE_PATH;
    return base ? { ...viteConfig, base } : viteConfig;
  },
};

export default config;
