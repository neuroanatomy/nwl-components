import { expect } from '@storybook/test';
import { nextTick, reactive } from 'vue';

import Chat from '@/components/project/Chat.vue';

export default {
  title: 'Project/Chat',
  component: Chat
};

const XSS = '<img src=x onerror="window.nwlVueChatXss = 1">';

const Template = (args) => ({
  components: { Chat },
  setup () {
    const messages = reactive([...(args.messages || [])]);
    const handleSend = (msg) => messages.push({ name: 'me', text: msg, own: true });

    return {
      messages,
      handleSend
    };
  },
  template: `
    <div style="height: 160px; width: 320px">
      <Chat :received-messages="messages" @send-message="handleSend" />
    </div>
  `
});

export const Default = Template.bind({});
Default.args = {
  messages: [{ name: 'ana', text: 'hello' }, 'bob joined', XSS]
};

// messages are text: HTML adds no element and runs nothing; Enter sends and the line shows
Default.play = async ({ canvasElement }) => {
  const log = canvasElement.querySelector('.messages');
  await expect(log.querySelectorAll('img').length).toBe(0);
  await expect(window.nwlVueChatXss).toBeUndefined();
  await expect(log.textContent).toBe(`ana: hellobob joined${XSS}`);
  const input = canvasElement.querySelector('input');
  input.value = ' <b>hi</b> ';
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await expect(input.value).toBe('');
  await nextTick();
  await expect(log.textContent).toBe(`ana: hellobob joined${XSS}me (me): <b>hi</b>`);
  await expect([...log.querySelectorAll('b')].map((b) => b.textContent)).toEqual(['ana:', 'me']);
};
