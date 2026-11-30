import { expect, waitFor } from '@storybook/test';
import { ref } from 'vue';

import AnnotationCell from '@/components/project/AnnotationCell.vue';

export default {
  title: 'Project/AnnotationCell',
  component: AnnotationCell
};

const XSS = '<img src=x onerror="window.nwlCellXss = 1">';
// a link whose address would close the attribute if it were written as HTML
const LINK = 'https://example.org/a" onmouseover="window.nwlCellXss = 1/atlas.json';

export const Default = () => ({
  components: { AnnotationCell },
  setup () {
    const edited = ref('');

    return { XSS, LINK, edited, text: ref('done') };
  },
  template: `
    <table><tbody><tr>
      <AnnotationCell class="html" :value="XSS" :index="0" selector="note" />
      <AnnotationCell class="link" :value="LINK" :index="0" selector="source" link-prefix="/mri?url=" />
      <AnnotationCell class="text" :value="text" :index="0" selector="status" @value-change="edited = $event[0]" />
    </tr></tbody></table>
    <output>{{ edited }}</output>
  `
});

// a value is written as text, a link's address only in href; an edit sends the cell's text
Default.play = async ({ canvasElement }) => {
  const $ = (s) => canvasElement.querySelector(s);
  await expect([$('td.html').textContent, $('td.html').childElementCount]).toEqual([XSS, 0]);
  const a = $('td.link a');
  await expect([a.getAttribute('href'), a.textContent, a.attributes.length]).toEqual([`/mri?url=${LINK}`, '/atlas.json', 1]);
  await expect(window.nwlCellXss).toBeUndefined();
  await expect([$('td.html').getAttribute('contenteditable'), $('td.link').getAttribute('contenteditable')]).toEqual(['true', 'false']);
  const td = $('td.text');
  td.textContent = 'done <b>again</b>';
  td.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await waitFor(() => expect($('output').textContent).toBe('done <b>again</b>'));
};
