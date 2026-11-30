<template>
  <td
    ref="root"
    v-once
    :contenteditable="editable"
    class="noEmpty"
    @input="emit('valueChange', [$event.currentTarget.textContent, index, selector]);"
  />
</template>
<script setup>
// The cell's content is written as text (3.10.0), never as HTML: a value is a user's annotation.
// A value starting with http is a link, its text the address's last part. Vue doesn't render
// the cell's content (v-once, no children): it is set here, and not while the cell is edited.
import { onMounted, ref, watch } from 'vue';

const props = defineProps({
  value: {
    type: String,
    default: ''
  },
  index: {
    type: Number,
    required: true
  },
  selector: {
    type: [String, Array],
    required: true
  },
  linkPrefix: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['valueChange']);
const isLink = (value) => typeof value === 'string' && value.startsWith('http');
const editable = !isLink(props.value);

const root = ref(null);

const show = () => {
  const td = root.value;
  const value = props.value ?? '';
  if (!isLink(value)) {
    td.textContent = value;

    return;
  }
  const a = document.createElement('a');
  a.href = props.linkPrefix ? `${props.linkPrefix}${value}` : value;
  a.textContent = value.substring(value.lastIndexOf('/'));
  td.replaceChildren(a);
};

onMounted(show);

watch(() => [props.value, props.linkPrefix], () => {
  if (document.activeElement === root.value) {
    return;
  }
  show();
});
</script>
<style scoped>
.noEmpty:empty:before {
  content: "Empty";
  color: var(--nwl-text-3);
}
</style>
