import { expect } from '@storybook/test';

import { chatInput, chatLog, textArea, toolsFrame } from '@/components/common/chat.js';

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

// The full toolbar's frame (toolsFrame, 3.9.0), with each app's own parts in its slots, as
// BrainBox (pen size after the buttons) and microdraw (the slice number in the drag handle) call
// it. The stories render the string as the apps do (as HTML); the tests read the outline, the
// slots, the icon URLs and computed styles, never pixels.
const iconPath = (name) => `/icons/${name}.svg?v="1"&a=<b>`;
// renders the frame in the story's box, as the apps do (as HTML); returns the icons asked for
const render = (canvasElement, parts) => {
  const icons = [];
  canvasElement.querySelector('.frame').innerHTML = toolsFrame({ iconUrl: (name) => icons.push(name) && iconPath(name), ...parts });

  return icons;
};
const SLIDER = '<div style="display:flex"><button type="button" id="prev" class="nwl-tool-button push">-</button><div id="slice" class="slider"></div></div>';
const BUTTONS = '<div style="display:flex"><button type="button" id="bubble" class="nwl-tool-button">Chat</button><button type="button" id="script" class="nwl-tool-button">Script</button></div>';
const PEN_SIZE = '<div id="penSizeBlock" style="flex:0 0 28px"><button type="button" class="nwl-tool-button">1</button></div>';
const frameStory = () => ({
  template: '<div class="frame" style="position: relative; width: 250px; height: 700px"></div>'
});

export const ToolsFrame = frameStory.bind({});
export const ToolsFrameWithSliceNumber = frameStory.bind({});

const ids = (el) => [...el.children].map((child) => child.id);

// the outline and its ids, in order; the slots in their blocks; the extra part after the buttons
const outline = async ($, extra) => {
  await expect(ids($('#tools-side'))).toEqual(['tools-minimized', 'tools-maximized']);
  const blocks = ['headerBlock', 'sliderBlock', 'buttonsBlock', ...extra, 'notificationsBlock', 'textInputBlock'];
  await expect(ids($('#tools-maximized'))).toEqual(blocks);
  await expect(ids($('#headerBlock > div')).filter(Boolean)).toEqual(['toolsDragHandle']);
  await expect([...$('#headerBlock').querySelectorAll('button')].map((b) => b.id)).toEqual(['display-minimize', 'display-left', 'display-right']);
  await expect($('#sliderBlock > div > #prev')).not.toBeNull();
  await expect($('#buttonsBlock > div > #bubble')).not.toBeNull();
  await expect(ids($('#textInputBlock'))).toEqual(['textInputBlockContent', 'textInputResize']);
  await expect(['#logChat .text', '#msg', '#logScript.hidden', '#notifications'].map((s) => $(s) !== null)).toEqual([true, true, true, true]);
};

// the icons come from iconUrl, its URL kept as it is in the src attribute
const iconUrls = async ($, icons) => {
  await expect(icons).toEqual(['bars', 'times-circle', 'caret-square-o-left', 'caret-square-o-right']);
  const srcs = ['#bars-icon', '#display-minimize img', '#display-left img', '#display-right img'].map((s) => $(s).getAttribute('src'));
  await expect(srcs).toEqual(icons.map(iconPath));
};

// the frame's own look (widgets.css): the menu icon centred, the drag handle's cursor
const look = async ($) => {
  const bars = getComputedStyle($('#bars-icon'));
  await expect([bars.position, bars.width, bars.transform.startsWith('matrix(1, 0, 0, 1, -14,')]).toEqual(['absolute', '28px', true]);
  await expect(getComputedStyle($('#toolsDragHandle')).cursor).toBe('grab');
  $('#toolsDragHandle').classList.add('dragging');
  await expect(getComputedStyle($('#toolsDragHandle')).cursor).toBe('grabbing');
  $('#toolsDragHandle').classList.remove('dragging');
};

// the frame works with chatInput and textArea (3.8.0): the chat shows as a column, and sends
const withHelpers = async ($) => {
  const sent = [];
  chatInput($('#msg'), (text) => sent.push(text));
  const area = textArea({ block: $('#textInputBlock'), chat: $('#logChat'), script: $('#logScript'), handle: $('#textInputResize') });
  area.show('Chat');
  await expect([getComputedStyle($('#logChat')).flexDirection, document.activeElement]).toEqual(['column', $('#msg')]);
  $('#msg').value = 'hi';
  $('#msg').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await expect(sent).toEqual(['hi']);
  await expect($('#textInputBlock').offsetHeight).toBeGreaterThanOrEqual(270);
  area.show('Script');
  await expect([$('#logChat').classList.contains('hidden'), $('#logScript').classList.contains('hidden')]).toEqual([true, false]);
  // hidden: no longer the column (each app's .hidden then hides it)
  await expect(getComputedStyle($('#logChat')).display).not.toBe('flex');
};

ToolsFrame.play = async ({ canvasElement }) => {
  const $ = (s) => canvasElement.querySelector(s);
  const icons = render(canvasElement, { slider: SLIDER, buttons: BUTTONS, extra: PEN_SIZE });
  await outline($, ['penSizeBlock']);
  await expect($('#slice-number')).toBeNull();
  await expect($('#toolsDragHandle').children.length).toBe(0);
  await iconUrls($, icons);
  await look($);
  await withHelpers($);
};

ToolsFrameWithSliceNumber.play = async ({ canvasElement }) => {
  const $ = (s) => canvasElement.querySelector(s);
  const icons = render(canvasElement, { slider: SLIDER, buttons: BUTTONS, sliceNumber: true });
  await outline($, []);
  await expect(ids($('#toolsDragHandle'))).toEqual(['slice-number']);
  await iconUrls($, icons);
};

// The script console's look (widgets.css) with the real codeflask 1.4.1 and consolita 0.2.1, the
// copies both viewers vendor (.storybook/static/vendor/, no CDN). codeflask adds its <style>s,
// outside any layer, after the page's stylesheets: in the document's <head> as in BrainBox, and
// in the shadow root as in microdraw (Consolita.init(el, root), widgets.css linked in that root).
const loadScript = (src) => new Promise((resolve, reject) => {
  if (document.querySelector(`script[src="${src}"]`)) {
    resolve();

    return;
  }
  const s = document.createElement('script');
  s.src = src;
  s.onload = resolve;
  s.onerror = reject;
  document.head.appendChild(s);
});
const CONSOLE = `<div style="display: flex; width: 250px; height: 150px; position: relative; font-size: 17px">
  <div id="logScript" class="text" style="flex: 1; height: auto"></div>
</div>`;
export const ScriptConsole = () => ({
  template: `<div>${CONSOLE}<div class="shadow-host"></div></div>`
});

// the colour a token gives, as computed
const tokenColour = (root, name) => {
  const el = document.createElement('div');
  el.style.color = `var(${name})`;
  root.appendChild(el);
  const { color } = getComputedStyle(el);
  el.remove();

  return color;
};

// font size inherited, wrapping, caret, background, position, code and message colours
const consoleLook = async (logScript) => {
  const message = document.createElement('span');
  message.className = 'token message';
  logScript.appendChild(message);
  const [wrapper, textarea, pre] = ['.codeflask', '.codeflask__textarea', '.codeflask__pre'].map((s) => getComputedStyle(logScript.querySelector(s)));
  await expect([textarea.fontSize, pre.fontSize, textarea.whiteSpace, pre.whiteSpace]).toEqual(['17px', '17px', 'pre-wrap', 'pre-wrap']);
  await expect([textarea.caretColor, wrapper.backgroundColor, wrapper.position]).toEqual([tokenColour(logScript, '--nwl-white'), tokenColour(logScript, '--nwl-bg-canvas'), 'relative']);
  await expect([pre.color, getComputedStyle(message).color]).toEqual([tokenColour(logScript, '--nwl-text'), tokenColour(logScript, '--nwl-danger')]);
};

// the widgets' stylesheet of this page, copied into a shadow root (as microdraw links it there)
const widgetsInto = (root) => {
  const sheet = [...document.styleSheets].find((ss) => [...ss.cssRules].some((r) => r.cssText.includes('#logScript')));
  const style = document.createElement('style');
  style.textContent = [...sheet.cssRules].map((r) => r.cssText).join('\n');
  root.appendChild(style);
};

ScriptConsole.play = async ({ canvasElement }) => {
  await loadScript('vendor/codeflask/codeflask.min.js');
  await loadScript('vendor/consolita/consolita.js');
  // codeflask adds its <style>s only once per id in the document: start from none
  document.querySelectorAll('#codeflask-style, #theme-default').forEach((el) => el.remove());

  // microdraw: in a shadow root, codeflask's <style>s added after the widgets
  const shadow = canvasElement.querySelector('.shadow-host').attachShadow({ mode: 'open' });
  widgetsInto(shadow);
  shadow.appendChild(new DOMParser().parseFromString(CONSOLE, 'text/html').body.firstChild);
  window.Consolita.init(shadow.querySelector('#logScript'), shadow);
  await expect(shadow.lastChild.id).toBe('theme-default');
  await consoleLook(shadow.querySelector('#logScript'));

  // BrainBox: codeflask's <style>s at the end of the document's <head>
  window.Consolita.init(canvasElement.querySelector('#logScript'));
  await expect(document.head.lastElementChild.id).toBe('theme-default');
  await consoleLook(canvasElement.querySelector('#logScript'));
};
