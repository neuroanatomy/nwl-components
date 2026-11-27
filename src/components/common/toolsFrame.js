// The frame of the viewers' full toolbar (BrainBox's MRI viewer, microdraw's histology viewer),
// as an HTML string: the minimised menu icon, the header (minimise, drag handle, left, right),
// the slots for each app's slider and buttons, the notifications line, and the chat and script
// area that chat.js's helpers drive. A string, not elements, because it must work in two places:
// BrainBox inserts it in the page at run time (`insertAdjacentHTML`, webpack 4), and microdraw
// renders it on the server (Node, `require`) into a mustache page (triple braces). So no DOM
// here, and nothing that needs a browser.
//
// The ids are the ones both apps' code and tests use; keep them. The look of the frame's own
// parts (the menu icon, the drag handle's cursor, the chat, the script console) is in
// widgets.css.

// a value put in an attribute between double quotes
const attribute = (value) => String(value)
  .replace(/&/gu, '&amp;')
  .replace(/"/gu, '&quot;')
  .replace(/</gu, '&lt;');

// a header button: the toolbar's chrome, pushed (microdraw's MUI.push, BrainBox's push)
const headerButton = (icon, { id, title, alt }) => `<div style="flex:0 0 28px"><button type="button" id="${id}" title="${title}" class="nwl-tool-button mui push noBorder"><img class="nwl-icon" alt="${alt}" src="${icon(id)}" /></button></div>`;

const headerIcons = {
  'display-minimize': 'times-circle',
  'display-left': 'caret-square-o-left',
  'display-right': 'caret-square-o-right'
};

/**
 * The full toolbar's frame, as an HTML string, with each app's slider and buttons in it.
 *
 * Only the library's markup and the app's own templates go in it, never user data: the slots
 * are put in as they are, as HTML. That is why microdraw may render it with triple braces.
 *
 * @param {object} parts The app's parts.
 * @param {Function} parts.iconUrl Gives the URL of an icon from its name (`'bars'` for
 *   `bars.svg`), as each app serves the icons: microdraw
 *   `(name) => '/lib/nwl-components/icons/' + name + '.svg'`. Called for `bars`,
 *   `times-circle`, `caret-square-o-left` and `caret-square-o-right`.
 * @param {string} [parts.slider] The app's HTML in `#sliderBlock` (its previous and next buttons
 *   and its slider, with its own classes and ids).
 * @param {string} [parts.buttons] The app's HTML in `#buttonsBlock` (its tools).
 * @param {string} [parts.extra] HTML after `#buttonsBlock`, before the notifications (BrainBox's
 *   `#penSizeBlock`).
 * @param {boolean} [parts.sliceNumber] Adds `#slice-number` in the drag handle (microdraw).
 * @returns {string} The frame: `#tools-side`, holding `#tools-minimized` and `#tools-maximized`.
 */
export const toolsFrame = ({ iconUrl, slider = '', buttons = '', extra = '', sliceNumber = false }) => {
  const url = (name) => attribute(iconUrl(name));
  const header = (id) => url(headerIcons[id]);

  return `<div id="tools-side" style="display:block;height:100%">
  <div id="tools-minimized">
    <div>
      <img id="bars-icon" alt="menu" src="${url('bars')}" />
    </div>
  </div>

  <div id="tools-maximized" style="display:flex;flex-direction:column;height:100%">

    <!-- tools hide/show, display left/right -->
    <div id="headerBlock" style="flex:0 1 28px;background:var(--nwl-bg-surface)">
      <div style="display:flex">
        ${headerButton(header, { id: 'display-minimize', title: 'Minimize toolbar', alt: 'close' })}
        <div id="toolsDragHandle" style="flex:1 1 auto" title="Drag to move toolbar">${sliceNumber ? '<div id="slice-number" style="padding:5px"></div>' : ''}</div>
        ${headerButton(header, { id: 'display-left', title: 'Display to the left', alt: 'left' })}
        ${headerButton(header, { id: 'display-right', title: 'Display to the right', alt: 'right' })}
      </div>
    </div>

    <!-- slider -->
    <div id="sliderBlock" style="flex:0 0 28px">${slider}</div>

    <!-- buttons -->
    <div id="buttonsBlock" style="flex:0 0 auto">${buttons}</div>
${extra}
    <!-- notifications -->
    <div id="notificationsBlock" style="flex:0 1 auto;position:relative;display:flex">
      <div style="flex:1 1 28px"><div id="notifications" class="label">Chat (disconnected)</div></div>
    </div>

    <!-- text input: the chat and the script console (chat.js textArea) -->
    <div id="textInputBlock" style="flex:1 1 270px;position:relative;display:flex;flex-direction:column;overflow:hidden">
      <div id="textInputBlockContent" style="flex:1;display:flex;flex-direction:column;overflow:hidden">
        <div style="flex:1 1 80px;display:flex">
          <div id="logChat">
            <div style="flex:1 1 30px;overflow:scroll">
              <div class="text" style="overflow:auto;overflow-wrap:anywhere;height:100%"></div>
            </div>
            <div style="flex:0"><input id="msg" type="text" style="width:100%" /></div>
          </div>
          <div id="logScript" class="text hidden" style="flex:1;height:auto"></div>
        </div>
      </div>
      <div id="textInputResize" style="flex:0 0 12px;cursor:ns-resize;display:flex;align-items:center;justify-content:center">
        <div style="width:30px;height:3px;border-radius:2px;background:rgba(255,255,255,0.35)"></div>
      </div>
    </div>

  </div>

</div>
`;
};
