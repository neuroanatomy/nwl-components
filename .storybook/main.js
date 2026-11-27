/** @type { import('@storybook/vue3-vite').StorybookConfig } */
const config = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-essentials',
    '@storybook/addon-interactions'
  ],
  framework: {
    name: '@storybook/vue3-vite',
    options: {}
  },
  // served files: the script console's vendored codeflask and consolita (static/vendor/), for
  // the Common/PlainChat ScriptConsole story; no CDN
  staticDirs: ['./static'],
  docs: {
    autodocs: 'tag'
  }
};
export default config;
