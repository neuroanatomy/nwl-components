import { action } from '@storybook/addon-actions';
import { expect, waitFor } from '@storybook/test';
import { ref } from 'vue';

import AdjustSettings from '@/components/project/AdjustSettings.vue';

export default {
  title: 'Project/Adjust Settings',
  component: AdjustSettings
};

const Template = (args) => ({
  components: { AdjustSettings },
  setup () {
    return {
      ...args,
      alphaValue: ref(0),
      brightnessValue: ref(0),
      contrastValue: ref(0),
      changeAlpha: action('changeAlpha'),
      changeBrightness: action('changeBrightness'),
      changeContrast: action('changeContrast')
    };
  },
  template: `
    <AdjustSettings
        v-model:alpha="alphaValue" @update:alpha="changeAlpha"
        v-model:brightness="brightnessValue" @update:brightness="changeBrightness"
        v-model:contrast="contrastValue" @update:contrast="changeContrast"
    />
    <div class="alpha">Alpha: {{ alphaValue }}</div>
    <div class="brightness">Brightness: {{ brightnessValue }}</div>
    <div class="contrast">Contrast: {{ contrastValue }}</div>
  `
});

export const Default = Template.bind({});

// three sliders without buttons: alpha, brightness and contrast, each its own v-model
Default.play = async ({ canvasElement }) => {
  const ranges = canvasElement.querySelectorAll('input[type=range]');
  await expect([ranges.length, canvasElement.querySelectorAll('.adjust-settings button').length]).toEqual([3, 0]);
  ['30', '60', '90'].forEach((value, i) => {
    ranges[i].value = value;
    ranges[i].dispatchEvent(new Event('input', { bubbles: true }));
  });
  const shown = () => ['alpha', 'brightness', 'contrast'].map((c) => canvasElement.querySelector(`.${c}`).textContent);
  await waitFor(() => expect(shown()).toEqual(['Alpha: 30', 'Brightness: 60', 'Contrast: 90']));
};
