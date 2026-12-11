<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch, nextTick} from 'vue';
import {highlightCode} from './worker-tasks';
const props = defineProps<{
  modelValue: string;
  language: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{'update:modelValue': [value: string]; run: []}>();
const lineCount = computed(() => props.modelValue.split('\n').length);
const scrollTop = ref(0);
async function keyboard(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    emit('run');
    return;
  }
  if (event.key !== 'Tab' || event.shiftKey || props.disabled) return;
  event.preventDefault();
  const field = event.target as HTMLTextAreaElement;
  const start = field.selectionStart;
  const end = field.selectionEnd;
  emit(
    'update:modelValue',
    props.modelValue.slice(0, start) + '  ' + props.modelValue.slice(end),
  );
  await nextTick();
  field.setSelectionRange(start + 2, start + 2);
}
const highlighted = ref('');
const warning = ref('');
const layer = ref<HTMLElement>();
let active = true;
const channel = Math.random().toString(36).slice(2);
let visible = false;
const editorRoot = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;
let highlightRequest: AbortController | undefined;
let serial = 0;
let highlightTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleHighlight() {
  ++serial;
  highlightRequest?.abort();
  clearTimeout(highlightTimer);
  highlighted.value = '';
  if (visible)
    highlightTimer = setTimeout(
      highlight,
      props.modelValue.length > 100_000
        ? 500
        : props.modelValue.length > 20_000
          ? 250
          : 120,
    );
}
async function highlight() {
  const current = ++serial;
  try {
    if (!visible || !active) return;
    highlightRequest?.abort();
    const request = new AbortController();
    highlightRequest = request;
    const html = await highlightCode(
      {code: props.modelValue, language: props.language, channel},
      request.signal,
    );
    if (!active || current !== serial) return;
    highlighted.value = html;
    warning.value = '';
  } catch (error) {
    if (
      !active ||
      current !== serial ||
      (error instanceof Error && error.name === 'AbortError')
    )
      return;
    warning.value = '高亮暂不可用，仍可编辑。';
  }
}
function sync(event: Event) {
  const textarea = event.target as HTMLTextAreaElement;
  scrollTop.value = textarea.scrollTop;
  if (layer.value) {
    layer.value.scrollTop = textarea.scrollTop;
    layer.value.scrollLeft = textarea.scrollLeft;
  }
}
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    visible = true;
    highlight();
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) highlight();
      else {
        highlightRequest?.abort();
        clearTimeout(highlightTimer);
        ++serial;
      }
    },
    {rootMargin: '200px'},
  );
  if (editorRoot.value) observer.observe(editorRoot.value);
});
watch(() => [props.modelValue, props.language], scheduleHighlight, {
  flush: 'sync',
});
onUnmounted(() => {
  active = false;
  observer?.disconnect();
  highlightRequest?.abort();
  ++serial;
  clearTimeout(highlightTimer);
});
</script>

<template>
  <div
    ref="editorRoot"
    class="highlight-editor"
    :class="{'is-highlighted': highlighted}"
  >
    <div class="editor-gutter" aria-hidden="true">
      <div :style="{transform: `translateY(-${scrollTop}px)`}">
        <span v-for="line in lineCount" :key="line">{{ line }}</span>
      </div>
    </div>
    <div
      ref="layer"
      class="highlight-layer"
      aria-hidden="true"
      v-html="highlighted"
    />
    <textarea
      :value="modelValue"
      aria-label="代码编辑器"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      wrap="off"
      :disabled="disabled"
      @keydown="keyboard"
      @input="
        emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)
      "
      @scroll="sync"
    />
  </div>
  <small v-if="warning">{{ warning }}</small>
</template>
