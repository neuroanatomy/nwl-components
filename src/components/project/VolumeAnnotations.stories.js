import { action } from '@storybook/addon-actions';
import { expect, waitFor } from '@storybook/test';

import brainboxProject from '@/components/project/TextAnnotations.brainbox.fixtures.json';
import VolumeAnnotations from '@/components/project/VolumeAnnotations.vue';


export default {
  title: 'Project/VolumeAnnotations',
  component: VolumeAnnotations
};

const Template = (args) => ({
  components: { VolumeAnnotations },
  setup () {
    return {
      ...args
    };
  },
  template: `
    <VolumeAnnotations
        :extract-keys="extractKeys"
        :annotations="volumeAnnotations"
        @select-annotation="selectVolumeAnnotation" />
  `
});

export const Brainbox = Template.bind({});

Brainbox.args = {
  extractKeys: () => {
    const keys = new Map();
    keys.set('Name', 'name');
    keys.set('Labels sets', 'labels');

    return keys;
  },
  selectVolumeAnnotation: action('select annotation'),
  volumeAnnotations: brainboxProject.files.list[0].mri.atlas
};

// one row per atlas, its name and label set; the first selected, then the one clicked
Brainbox.play = async ({ canvasElement }) => {
  const atlases = Brainbox.args.volumeAnnotations;
  const rows = [...canvasElement.querySelectorAll('#volAnnotations tbody tr')];
  await expect(rows.map((tr) => [...tr.cells].map((td) => td.textContent.trim()))).toEqual(atlases.map((a) => [a.name, a.labels]));
  await expect(rows[0].getAttribute('aria-selected')).toBe('true');
  rows[1].click();
  await waitFor(() => expect(rows.map((tr) => tr.getAttribute('aria-selected'))).toEqual(atlases.map((_a, i) => String(i === 1))));
};
