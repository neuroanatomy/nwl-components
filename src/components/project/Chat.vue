<template>
  <div class="chat">
    <div class="overlay">
      <div class="notifications">
        {{ notification }}
      </div>
      <!-- filled by chatLog (nwl-components/chat): text only, never HTML -->
      <div
        class="messages"
        ref="messagesRef"
      />
      <input
        type="text"
        ref="inputRef"
      >
    </div>
  </div>
</template>
<script setup>
// The Vue way into nwl-components/chat (3.10.0): the log is chatLog's and the input chatInput's,
// so a message is written as text (names and messages come from other users), as in the viewers.
// Vue doesn't render the log's lines: chatLog appends them to an element Vue leaves empty.
import { onMounted, ref, watch } from 'vue';

import { chatInput, chatLog } from '@/components/common/chat.js';

const props = defineProps({
  notification: {
    type: String,
    default: ''
  },
  // each message is a string (a line of text) or chatLog's { name, text, own, href }
  receivedMessages: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['sendMessage']);

const messagesRef = ref(null);
const inputRef = ref(null);

let log = null;
let shown = [];

const line = (msg) => (typeof msg === 'object' && msg !== null ? msg : { text: msg });

// appends the messages not shown yet; when earlier ones changed, shows them all again
const render = () => {
  const list = props.receivedMessages;
  const same = shown.length <= list.length && shown.every((msg, i) => msg === list[i]);
  if (!same) {
    messagesRef.value.textContent = '';
    shown = [];
  }
  list.slice(shown.length).forEach((msg) => log.append(line(msg)));
  shown = [...list];
};

onMounted(() => {
  log = chatLog(messagesRef.value);
  chatInput(inputRef.value, (text) => emit('sendMessage', text));
  render();
});

watch(() => props.receivedMessages, () => { if (log) { render(); } }, { deep: true });
</script>
<style scoped>
.chat {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    position: relative;
    min-height: 60px;
}

.overlay {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    position: absolute;
}

.messages {
    border: thin solid var(--nwl-border);
    background: var(--nwl-black);
    opacity: 0.5;
    border-radius: var(--nwl-radius-sm);
    margin: 1px 0px;
    user-select: text;
    overflow: auto;
    padding: 3px;
    flex: 1;
}

input {
    color: var(--nwl-text-inverse);
    height: 22px;
}
</style>
