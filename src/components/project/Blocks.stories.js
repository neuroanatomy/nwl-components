import { expect } from '@storybook/test';

import Button from '@/components/common/Button.vue';
import ButtonsGroup from '@/components/project/ButtonsGroup.vue';
import Col from '@/components/project/Col.vue';
import Row from '@/components/project/Row.vue';

// The layout blocks of a tools palette: Row, Col and ButtonsGroup.
export default {
  title: 'Project/Blocks'
};

export const RowsColsAndGroups = () => ({
  components: { Button, ButtonsGroup, Col, Row },
  template: `
    <div style="width: 600px">
      <Row centered>
        <Col><Button>A</Button></Col>
        <Col><Button>B</Button></Col>
      </Row>
      <Row>
        <ButtonsGroup full-width>
          <Button>Sag</Button>
          <Button>Cor</Button>
          <Button>Axi</Button>
        </ButtonsGroup>
      </Row>
    </div>
  `
});

// a Row is a wrapping flex row, its Cols share it; a group joins its buttons edge to edge
RowsColsAndGroups.play = async ({ canvasElement }) => {
  const [first, second] = canvasElement.querySelectorAll('.row');
  await expect([getComputedStyle(first).display, getComputedStyle(first).flexWrap, first.classList.contains('centered')]).toEqual(['flex', 'wrap', true]);
  const cols = [...first.querySelectorAll('.col')];
  await expect(cols.map((c) => c.getBoundingClientRect().width)).toEqual([300, 300]);
  const group = second.querySelector('.group');
  await expect(group.classList.contains('full-width')).toBe(true);
  const buttons = [...group.querySelectorAll('button')];
  await expect(buttons.map((b) => b.textContent.trim())).toEqual(['Sag', 'Cor', 'Axi']);
  await expect(buttons.map((b) => getComputedStyle(b).marginLeft)).toEqual(['0px', '0px', '0px']);
  await expect(buttons.map((b) => getComputedStyle(b).borderRadius)).toEqual(['0px', '0px', '0px']);
};
