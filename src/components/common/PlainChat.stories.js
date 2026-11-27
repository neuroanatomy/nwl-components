import { expect } from '@storybook/test';

import { chatInput, chatLog, textArea } from '@/components/common/chat.js';

// Unit tests of the chat and script area helpers (`nwl-components/chat`) on plain markup, as the
// viewers' `toolsFull` has it (BrainBox's MRI viewer, microdraw's histology viewer). Events are
// dispatched; sizes are compared as numbers of px, never as pixels of an image.
export default {
  title: 'Common/PlainChat'
};

const XSS = '<img src=x onerror="window.nwlChatXss = 1">';

export const ChatLog = () => ({
  template: `<div style="width: 320px">
    <div class="text" style="height: 60px; overflow: auto; border: 1px solid #888; font: 14px sans-serif"></div>
  </div>`
});
// a name or a message holding HTML shows as text and adds no element
const htmlAsText = async (el, log) => {
  log.append({ name: XSS, text: XSS });
  await expect(el.querySelectorAll('img').length).toBe(0);
  await expect([...el.children].map((n) => n.tagName)).toEqual(['B', 'BR']);
  await expect(el.textContent).toBe(`${XSS}: ${XSS}`);
  await expect(window.nwlChatXss).toBeUndefined();
};

// own lines: the name in bold, then (me) in italics; a link holds the bold name
const ownAndLinks = async (el, log) => {
  el.textContent = '';
  log.append({ name: 'ana', text: 'hello', own: true });
  await expect(el.textContent).toBe('ana (me): hello');
  await expect([el.querySelector('b').textContent, el.querySelector('i').textContent]).toEqual(['ana', '(me)']);
  el.textContent = '';
  log.append({ name: 'bob', text: 'look', href: '/mri?url=a&b=1' });
  const a = el.querySelector('a');
  await expect([a.getAttribute('href'), a.children.length, a.firstChild.tagName, a.textContent]).toEqual(['/mri?url=a&b=1', 1, 'B', 'bob:']);
  await expect(el.textContent).toBe('bob: look');
};

// a notice: a name alone, or a text alone; the log scrolls to the bottom after each line
const noticesAndScroll = async (el, log) => {
  el.textContent = '';
  log.append({ name: 'Connected' });
  log.append({ text: 'carl left' });
  await expect(el.innerHTML).toBe('<b>Connected</b><br>carl left<br>');
  for (let i = 0; i < 20; i += 1) { log.append({ name: 'dan', text: `line ${i}` }); }
  await expect(el.scrollHeight).toBeGreaterThan(el.clientHeight);
  await expect(el.scrollTop + el.clientHeight).toBeGreaterThanOrEqual(el.scrollHeight - 1);
};

ChatLog.play = async ({ canvasElement }) => {
  const el = canvasElement.querySelector('.text');
  const log = chatLog(el);
  await htmlAsText(el, log);
  await ownAndLinks(el, log);
  await noticesAndScroll(el, log);
};

export const ChatInput = () => ({
  template: '<input id="msg" type="text" style="width: 320px">'
});
ChatInput.play = async ({ canvasElement }) => {
  const input = canvasElement.querySelector('#msg');
  const sent = [];
  await expect(chatInput(input, (text) => sent.push(text))).toBe(input);
  const key = (k) => input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

  // Enter sends the trimmed text and clears the input
  input.value = '  hello <b>you</b>  ';
  key('Enter');
  await expect([sent, input.value]).toEqual([['hello <b>you</b>'], '']);

  // empty text, or spaces only, sends nothing and stays
  key('Enter');
  input.value = '   ';
  key('Enter');
  await expect([sent.length, input.value]).toEqual([1, '   ']);

  // another key sends nothing
  input.value = 'abc';
  key('a');
  await expect([sent.length, input.value]).toEqual([1, 'abc']);
};

export const TextArea = () => ({
  template: `<div class="column" style="display: flex; flex-direction: column; width: 320px; height: 600px; border: 1px solid #888">
    <div id="textInputBlock" style="flex: 0 0 270px; position: relative; display: flex; flex-direction: column; overflow: hidden">
      <div style="flex: 1; display: flex">
        <div id="logChat" style="flex: 1">
          <div class="text"></div>
          <input id="msg" type="text">
        </div>
        <div id="logScript" class="hidden" style="flex: 1"><textarea></textarea></div>
      </div>
      <div id="textInputResize" style="flex: 0 0 12px; cursor: ns-resize; background: #888"></div>
    </div>
  </div>`
});
// Chat and Script show the area and focus the input or the textarea; anything else hides it
const switchModes = async ($, area) => {
  const [block, chat, script] = ['#textInputBlock', '#logChat', '#logScript'].map($);
  const hidden = () => [chat, script].map((el) => el.classList.contains('hidden'));
  area.show('Chat');
  await expect([block.style.display, hidden(), document.activeElement]).toEqual(['flex', [false, true], $('#msg')]);
  area.show('Script');
  await expect([block.style.display, hidden(), document.activeElement]).toEqual(['flex', [true, false], $('#logScript textarea')]);
  area.show('');
  await expect(block.style.display).toBe('none');
  area.show('Chat');
};

// the mouse resizes the area, down to minHeight (100) and no further; mouseup ends the drag
const mouseResize = async (block, handle) => {
  const mouse = (target, type, clientY) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, clientY }));
  await expect(block.offsetHeight).toBe(270);
  await expect(mouse(handle, 'mousedown', 300)).toBe(false); // default prevented: no text selection
  mouse(document, 'mousemove', 350);
  await expect([block.style.flex, block.offsetHeight]).toEqual(['0 0 320px', 320]);
  mouse(document, 'mousemove', -500);
  await expect([block.style.flex, block.offsetHeight]).toEqual(['0 0 100px', 100]);
  mouse(document, 'mouseup', -500);
  mouse(document, 'mousemove', 400);
  await expect(block.offsetHeight).toBe(100);
};

// a finger resizes it too; the page doesn't scroll (touch listeners not passive)
const touchResize = async (block, handle) => {
  const touch = (target, type, clientY) => {
    const touches = type === 'touchend' ? [] : [new Touch({ identifier: 1, target: handle, clientY })];

    return target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches, changedTouches: touches }));
  };
  await expect(touch(handle, 'touchstart', 100)).toBe(false);
  await expect(touch(document, 'touchmove', 160)).toBe(false);
  await expect(block.offsetHeight).toBe(160);
  touch(document, 'touchmove', 0);
  await expect(block.offsetHeight).toBe(100);
  touch(document, 'touchend', 0);
  touch(document, 'touchmove', 300);
  await expect(block.offsetHeight).toBe(100);
};

TextArea.play = async ({ canvasElement }) => {
  const $ = (s) => canvasElement.querySelector(s);
  const [block, chat, script, handle] = ['#textInputBlock', '#logChat', '#logScript', '#textInputResize'].map($);
  const area = textArea({ block, chat, script, handle });
  await switchModes($, area);
  await mouseResize(block, handle);
  await touchResize(block, handle);
};
