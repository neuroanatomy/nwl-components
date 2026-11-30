import { action } from '@storybook/addon-actions';
import { expect, waitFor } from '@storybook/test';
import { get, forEach } from 'lodash-es';

import brainboxProject from '@/components/project/TextAnnotations.brainbox.fixtures.json';
import microdrawFiles from '@/components/project/TextAnnotations.microdraw.fixtures.json';
import TextAnnotations from '@/components/project/TextAnnotations.vue';


export default {
  title: 'Project/TextAnnotations',
  component: TextAnnotations
};

const Template = (args) => ({
  components: { TextAnnotations },
  setup () {
    return {
      ...args
    };
  },
  template: `
    <TextAnnotations
      projectName="bcprimates3"
      :extractKeys="extractKeys"
      currentFileID="624eafaa6c930bb4648d0550"
      @value-change="valueChange"
      @select-file="selectFile"
      :files="files" />
  `
});

export const Brainbox = Template.bind({});
export const Microdraw = Template.bind({});

const defaultArgs = {
  valueChange: action('value changed'),
  selectFile: action('file selected')
};

Brainbox.args = {
  ...defaultArgs,
  extractKeys: (files) => {
    const keys = new Map();
    keys.set('Name', 'name');
    keys.set('File', 'source');
    files.forEach((file) => {
      const annotations = get(file, ['mri', 'annotations', brainboxProject.shortname]);
      if (!annotations) { return; }
      forEach(annotations, (_value, key) => {
        keys.set(key, ['mri', 'annotations', brainboxProject.shortname, key, 'data']);
      });
    });

    return keys;
  },

  files: brainboxProject.files.list
};

Microdraw.args = {
  ...defaultArgs,
  extractKeys: () => {
    const keys = new Map();
    keys.set('Name', 'name');
    keys.set('File', 'source');

    return keys;
  },

  files: microdrawFiles
};

// one row per file, a cell per key, written as text; an http value is a link to it
const rowsOf = (canvasElement) => [...canvasElement.querySelectorAll('#annotations tbody tr')];

Brainbox.play = async ({ canvasElement }) => {
  const { files } = Brainbox.args;
  const rows = rowsOf(canvasElement);
  await expect(rows.length).toBe(files.length);
  await expect(rows.map((tr) => tr.cells[0].textContent)).toEqual(files.map((f) => f.name));
  const keys = [...canvasElement.querySelectorAll('#annotations thead th')].map((th) => th.textContent.trim());
  await expect(keys).toEqual([...Brainbox.args.extractKeys(files).keys()]);
  await expect(keys.slice(0, 4)).toEqual(['Name', 'File', 'Comments', 'Status']);
  await expect(rows[0].cells[2].textContent).toBe(files[0].mri.annotations[brainboxProject.shortname].Comments.data);
};

Microdraw.play = async ({ canvasElement }) => {
  const files = microdrawFiles;
  const rows = rowsOf(canvasElement);
  await expect(rows.length).toBe(files.length);
  await expect(rows.map((tr) => tr.cells[0].textContent)).toEqual(files.map((f) => f.name));
  const link = rows[0].cells[1].querySelector('a');
  await expect([link.getAttribute('href'), link.textContent]).toEqual([files[0].source, '/manatee_cell.json']);
  await expect(rows[0].cells[1].getAttribute('contenteditable')).toBe('false');
  // a click selects the row
  rows[2].click();
  await waitFor(() => expect(rows[2].getAttribute('aria-selected')).toBe('true'));
};
