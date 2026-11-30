import { action } from '@storybook/addon-actions';
import { expect, waitFor } from '@storybook/test';
import { ref } from 'vue';

import RangeSlider from '@/components/project/RangeSlider.vue';

export default {
  title: 'Project/RangeSlider',
  component: RangeSlider
};

const Template = (args) => ({
  components: { RangeSlider },
  setup () {
    return {
      ...args,
      value: ref(0),
      change: action('input')
    };
  },
  template: `
    <RangeSlider :max="100" v-model="value" @update:modelValue="change" />
    <output>{{ value }}</output>
  `
});

export const Default = Template.bind({});

// + and - step by one, within 0 and max; the slider sets the value
Default.play = async ({ canvasElement }) => {
  const [minus, plus] = canvasElement.querySelectorAll('button');
  const range = canvasElement.querySelector('input[type=range]');
  const shown = () => canvasElement.querySelector('output').textContent;
  minus.click();
  await waitFor(() => expect(shown()).toBe('0'));
  plus.click();
  await waitFor(() => expect([shown(), range.value]).toEqual(['1', '1']));
  range.value = '100';
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await waitFor(() => expect(shown()).toBe('100'));
  plus.click();
  await waitFor(() => expect(shown()).toBe('100'));
};
