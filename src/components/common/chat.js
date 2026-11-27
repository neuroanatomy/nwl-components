// The viewers' chat and script area (BrainBox's MRI viewer, microdraw's histology viewer), in
// plain DOM: the chat log, the chat input, and the area's Chat/Script switch and resize. No Vue
// import here: this file is also built alone as `nwl-components/chat` (a UMD global
// `nwlComponentsChat` for pages with no bundle).
//
// Every helper takes elements, not selectors: microdraw's viewer is in a shadow root, where
// `document.querySelector` doesn't reach. The WebSocket code (sending, receiving, names) stays in
// each app.
//
// No script loading: the script console stays `Consolita.init(el, root)` in each app, after the
// app has loaded its own copies of codeflask and consolita. The apps pin and vendor those files
// (codeflask 1.4.1, consolita 0.2.1, with checksums); a library must not load code from a CDN
// into their pages. textArea() only shows the console's element and focuses its textarea.

/**
 * A chat log: lines of text appended to an element, which scrolls to the bottom after each.
 * Names and messages come from other users: they are set as text (`textContent`,
 * `createElement`), never as HTML.
 *
 * @param {HTMLElement} el The log (the apps' `#logChat .text`).
 * @returns {{append: Function}} `append({ name, text, own, href })` adds a line: the name in
 *   bold, inside a link to `href` when given; `(me)` in italics after it when `own`; then `: `
 *   and the text. Either the name or the text may be left out (a notice).
 */
export const chatLog = (el) => {
  const doc = el.ownerDocument;
  const element = (tag, text) => {
    const node = doc.createElement(tag);
    node.textContent = text;

    return node;
  };
  const known = (value) => typeof value !== 'undefined' && value !== null && value !== '';
  // the name in bold, in a link when href is set, then (me) for an own line, then the colon
  const nameParts = (name, own, href, hasText) => {
    const bold = element('b', own || !hasText ? String(name) : `${name}:`);
    let nameNode = bold;
    if (href) {
      nameNode = doc.createElement('a');
      nameNode.href = href;
      nameNode.appendChild(bold);
    }
    const parts = [nameNode];
    if (own) { parts.push(' ', element('i', '(me)'), hasText ? ':' : ''); }

    return parts;
  };

  return {
    append ({ name, text, own = false, href } = {}) {
      const hasText = known(text);
      const parts = known(name) ? nameParts(name, own, href, hasText) : [];
      if (hasText) { parts.push(known(name) ? ' ' : '', String(text)); }
      parts.push(doc.createElement('br'));
      el.append(...parts.filter((part) => part !== ''));
      el.scrollTop = el.scrollHeight;
    }
  };
};

/**
 * A chat input: Enter calls `onSend` with the trimmed text and clears the input. Empty text
 * (or only spaces) sends nothing and leaves the input as it is.
 *
 * @param {HTMLInputElement} input The input (the apps' `#msg`).
 * @param {Function} onSend Called with the text to send.
 * @returns {HTMLInputElement} The input.
 */
export const chatInput = (input, onSend) => {
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) { return; }
    const value = input.value.trim();
    if (value === '') { return; }
    input.value = '';
    onSend(value);
  });

  return input;
};

/**
 * Make `handle` resize `block` vertically, with the mouse and with a finger (touch listeners
 * with `{passive: false}`, so the page doesn't scroll): the block's `flex` becomes
 * `0 0 <height>px`, at least `minHeight`.
 *
 * @param {HTMLElement} handle The strip dragged (the apps' `#textInputResize`).
 * @param {HTMLElement} block The area resized (the apps' `#textInputBlock`).
 * @param {number} minHeight The smallest height, in px.
 * @returns {void}
 */
const resizeBlock = (handle, block, minHeight) => {
  const doc = handle.ownerDocument;
  const resizer = (startY) => {
    const startHeight = block.offsetHeight;

    return (y) => { block.style.flex = `0 0 ${Math.max(minHeight, startHeight + y - startY)}px`; };
  };
  const follow = (moveType, endType, onMove, options) => {
    const onEnd = () => {
      doc.removeEventListener(moveType, onMove, options);
      doc.removeEventListener(endType, onEnd);
    };
    doc.addEventListener(moveType, onMove, options);
    doc.addEventListener(endType, onEnd);
  };

  handle.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const resize = resizer(e.clientY);
    follow('mousemove', 'mouseup', (ev) => { resize(ev.clientY); });
  });
  handle.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const resize = resizer(e.touches[0].clientY);
    follow('touchmove', 'touchend', (ev) => {
      ev.preventDefault();
      resize(ev.touches[0].clientY);
    }, { passive: false });
  }, { passive: false });
};

/**
 * The chat and script area: a Chat/Script switch, and a strip that resizes it.
 *
 * @param {object} parts The area's elements.
 * @param {HTMLElement} parts.block The area (the apps' `#textInputBlock`), shown with
 *   `display: flex` (as in their `toolsFull`) and hidden with `display: none`.
 * @param {HTMLElement} parts.chat The chat (`#logChat`), holding the chat input.
 * @param {HTMLElement} parts.script The script console (`#logScript`), started by the app
 *   (`Consolita.init`).
 * @param {HTMLElement} [parts.handle] The resize strip (`#textInputResize`); none, no resize.
 * @param {number} [parts.minHeight] The area's smallest height when resized, in px.
 * @returns {{show: Function}} `show(mode)`: `'Chat'` shows the area and the chat and focuses
 *   its input; `'Script'` shows the area and the console and focuses its textarea; anything
 *   else hides the area. The chat and the console are switched with the class `hidden`.
 */
export const textArea = ({ block, chat, script, handle, minHeight = 100 }) => {
  if (handle) { resizeBlock(handle, block, minHeight); }
  const focus = (el, selector) => {
    const target = el.querySelector(selector);
    if (target) { target.focus(); }
  };

  return {
    show (mode) {
      switch (mode) {
      case 'Chat':
        block.style.display = 'flex';
        script.classList.add('hidden');
        chat.classList.remove('hidden');
        focus(chat, '#msg, input');
        break;
      case 'Script':
        block.style.display = 'flex';
        script.classList.remove('hidden');
        chat.classList.add('hidden');
        focus(script, 'textarea');
        break;
      default:
        block.style.display = 'none';
      }
    }
  };
};

// The full toolbar's frame (3.9.0), holding the area these helpers drive: in this entry too, so
// microdraw's server can `require('nwl-components/chat')` for it.
export { toolsFrame } from './toolsFrame.js';
