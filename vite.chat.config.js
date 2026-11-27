import path from 'path';

import { defineConfig } from 'vite';

// The Vue-free chat and script area helpers alone (src/components/common/chat.js), for the
// viewers, built without Vue: `import { chatLog, chatInput, textArea } from 'nwl-components/chat'`,
// or, on a page with no bundle, dist/chat/nwl-components-chat.umd.js in a <script>, as the
// global `nwlComponentsChat`. Also the toolbar frame, `toolsFrame` (3.9.0), which microdraw's
// server loads in Node: `require('nwl-components/chat')` (the UMD file). Built after the main library (npm run build) into dist/chat/; no
// Vue, no CSS. Made as vite.panel.config.js.
export default defineConfig({
  build: {
    target: 'es2015', // as vite.config.js: BrainBox's webpack 4
    outDir: 'dist/chat',
    lib: {
      entry: path.resolve(__dirname, 'src/components/common/chat.js'),
      name: 'nwlComponentsChat',
      fileName: (format) => `nwl-components-chat.${format}.js`
    }
  }
});
