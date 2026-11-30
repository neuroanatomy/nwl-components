import { expect, waitFor } from '@storybook/test';

import ScriptConsole from '@/components/project/ScriptConsole.vue';

export default {
  title: 'Project/ScriptConsole',
  component: ScriptConsole
};

// the copies both viewers vendor (codeflask 1.4.1, consolita 0.2.1), served by Storybook from
// .storybook/static/vendor/: the app gives the addresses, the component has none of its own
const SCRIPTS = ['vendor/codeflask/codeflask.min.js', 'vendor/consolita/consolita.js'];

const Template = (args) => ({
  components: { ScriptConsole },
  setup () {
    return { args };
  },
  // two consoles, and another #logScript on the page that they leave alone
  template: `
    <div style="display: flex; gap: 10px; width: 520px; height: 120px">
      <ScriptConsole v-bind="args" class="first" />
      <ScriptConsole v-bind="args" class="second" />
    </div>
    <div id="logScript"></div>
  `
});

export const Default = Template.bind({});
Default.args = { scripts: SCRIPTS };

// started with the given scripts, each console in its own element; no request to another host
Default.play = async ({ canvasElement }) => {
  const [first, second] = ['.first', '.second'].map((s) => canvasElement.querySelector(s));
  await waitFor(() => expect([first, second].map((el) => el.querySelectorAll('textarea').length)).toEqual([1, 1]));
  await expect(canvasElement.querySelector('#logScript').childElementCount).toBe(0);
  const loaded = [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));
  await expect(SCRIPTS.every((src) => loaded.filter((l) => l === src).length === 1)).toBe(true);
  const elsewhere = performance.getEntriesByType('resource')
    .filter((r) => (/^https?:/).test(r.name))
    .map((r) => new URL(r.name).origin)
    .filter((origin) => origin !== window.location.origin);
  await expect(elsewhere).toEqual([]);
};
