<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch, nextTick} from 'vue';
import {editorWindow, splitHighlightedLines} from './editor-window';
import {highlightCode} from './worker-tasks';
const props = defineProps<{
  modelValue: string;
  language: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{'update:modelValue': [value: string]; run: []}>();
const lineCount = computed(() => props.modelValue.split('\n').length);
const scrollTop = ref(0),
  scrollLeft = ref(0),
  viewportHeight = ref(340);
const field = ref<HTMLTextAreaElement>();
const windowed = computed(() =>
  editorWindow(lineCount.value, scrollTop.value, viewportHeight.value),
);
const renderedWindow = ref({start: -1, end: -1});
const parsed = computed(() => splitHighlightedLines(highlighted.value));
const windowHtml = computed(() => {
  const result = parsed.value;
  const {start, end} = windowed.value,
    buffer = renderedWindow.value;
  if (!result || start < buffer.start || end > buffer.end) return '';
  return (
    result.prefix +
    result.lines.slice(start - buffer.start, end - buffer.start).join('\n') +
    result.suffix
  );
});
function measureViewport() {
  if (!field.value) return;
  scrollTop.value = field.value.scrollTop;
  scrollLeft.value = field.value.scrollLeft;
  viewportHeight.value = field.value.clientHeight;
}
let resize: ResizeObserver | undefined;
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
let active = true;
const channel = Math.random().toString(36).slice(2);
let visible = false;
const editorRoot = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;
let highlightRequest: AbortController | undefined;
let serial = 0;
let highlightTimer: ReturnType<typeof setTimeout> | undefined;
let contentPending = false;
function scheduleHighlight() {
  contentPending = true;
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
  contentPending = false;
  highlightTimer = undefined;
  const current = ++serial;
  try {
    if (!visible || !active) return;
    highlightRequest?.abort();
    const request = new AbortController();
    highlightRequest = request;
    const start = Math.max(0, windowed.value.start - 48);
    const end = Math.min(lineCount.value, windowed.value.end + 48);
    const html = await highlightCode(
      {code: props.modelValue, language: props.language, channel, start, end},
      request.signal,
    );
    if (!active || current !== serial) return;
    if (start > windowed.value.start || end < windowed.value.end) {
      highlightTimer = setTimeout(highlight, 0);
      return;
    }
    renderedWindow.value = {start, end};
    highlighted.value = html;
    warning.value = '';
    await nextTick();
    if (active) measureViewport();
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
  scrollLeft.value = textarea.scrollLeft;
  viewportHeight.value = textarea.clientHeight;
}
onMounted(() => {
  measureViewport();
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(measureViewport);
    if (field.value) resize.observe(field.value);
  }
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
        highlightTimer = undefined;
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
watch(
  () => [windowed.value.start, windowed.value.end],
  ([start, end], previous) => {
    if (previous && start === previous[0] && end === previous[1]) return;
    if (!visible || !active || contentPending) return;
    const buffer = renderedWindow.value;
    if (
      highlighted.value &&
      (buffer.start === 0 || start >= buffer.start + 16) &&
      (buffer.end === lineCount.value || end <= buffer.end - 16)
    )
      return;
    if (highlightTimer === undefined)
      highlightTimer = setTimeout(highlight, 16);
  },
  {flush: 'post'},
);
onUnmounted(() => {
  active = false;
  observer?.disconnect();
  resize?.disconnect();
  highlightRequest?.abort();
  ++serial;
  clearTimeout(highlightTimer);
});
</script>

<template>
  <div
    ref="editorRoot"
    class="highlight-editor"
    :class="{'is-highlighted': windowHtml}"
  >
    <div class="editor-gutter" aria-hidden="true">
      <div :style="{transform: `translateY(${windowed.offset - scrollTop}px)`}">
        <span v-for="line in windowed.numbers" :key="line">{{ line }}</span>
      </div>
    </div>
    <div class="highlight-layer" aria-hidden="true" style="overflow: hidden">
      <div
        :style="{
          transform: `translate(${-scrollLeft}px, ${windowed.offset - scrollTop}px)`,
        }"
        v-html="windowHtml"
      />
    </div>
    <textarea
      ref="field"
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
