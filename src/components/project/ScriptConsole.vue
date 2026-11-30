<template>
  <div
    ref="consoleRef"
    class="nwl-script-console"
  />
</template>
<script>
// one load per address and page, shared by every console (module scope, not per instance)
const loading = new Map();
const loadScript = (src) => {
  if (!loading.has(src)) {
    loading.set(src, new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`ScriptConsole: could not load ${src}`));
      document.head.appendChild(s);
    }));
  }

  return loading.get(src);
};
</script>
<script setup>
// The script console (codeflask and consolita), in its own element (a template ref, no global
// id). It loads no code from elsewhere (3.10.0): the app gives the addresses of its own copies
// (`scripts`, loaded in order, each once per page) or an already loaded Consolita
// (`consolita`). The apps vendor codeflask 1.4.1 and consolita 0.2.1.
//
// consolita keeps one console per page (its state is a module variable): a second console
// starts, but the Enter of either runs in the last one started.
import { onMounted, ref } from 'vue';

const props = defineProps({
  // addresses of the app's codeflask and consolita, in that order: no default, no CDN
  scripts: {
    type: Array,
    default: () => []
  },
  // an already loaded Consolita ({ init }); otherwise window.Consolita, after `scripts`
  consolita: {
    type: Object,
    default: null
  },
  // where codeflask adds its <style>s, e.g. a shadow root; the document's <head> otherwise
  styleParent: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['ready', 'error']);

const consoleRef = ref(null);

onMounted(async () => {
  try {
    for (const src of props.scripts) {
      // in order: consolita needs codeflask's globals
      // eslint-disable-next-line no-await-in-loop
      await loadScript(src);
    }
    const consolita = props.consolita || window.Consolita;
    if (!consolita) {
      throw new Error('ScriptConsole: no Consolita (give `scripts` or `consolita`)');
    }
    if (props.styleParent) {
      consolita.init(consoleRef.value, props.styleParent);
    } else {
      consolita.init(consoleRef.value);
    }
    emit('ready', consoleRef.value);
  } catch (err) {
    emit('error', err);
  }
});
</script>
<style scoped>
.nwl-script-console {
    border: thin solid var(--nwl-border);
    border-radius: var(--nwl-radius-sm);
    width: 100%;
    position: relative;
    height: 100%;
    min-height: 60px;
}
/* codeflask injects its own CSS, unlayered, which wins over the library's layers: these
   overrides need !important (an important declaration in a layer beats unlayered CSS) */
.nwl-script-console :deep(.codeflask__flatten) {
    white-space: pre-wrap !important;
    word-wrap: break-word !important;
    caret-color: var(--nwl-white) !important;
    font-size: inherit !important;
}
.nwl-script-console :deep(.codeflask) {
    background: var(--nwl-black) !important;
}
.nwl-script-console :deep(.codeflask__pre),
.nwl-script-console :deep(.codeflask__code) {
    color: var(--nwl-text) !important;
}
</style>
