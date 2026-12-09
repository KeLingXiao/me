<script setup lang="ts">
import {computed, nextTick, onMounted, onUnmounted, ref} from 'vue';
import {topics} from '../../../shared/topics';
const value = defineModel<string>({default: ''});
const choices = [{id: '', title: '全部方向'}, ...topics];
const open = ref(false),
  cursor = ref(0),
  root = ref<HTMLElement>(),
  trigger = ref<HTMLButtonElement>(),
  list = ref<HTMLElement>();
const current = computed(
  () => choices.find((c) => c.id === value.value)?.title || '全部方向',
);
function show() {
  open.value = true;
  cursor.value = Math.max(
    0,
    choices.findIndex((c) => c.id === value.value),
  );
  nextTick(() => list.value?.focus());
}
function select(index: number) {
  value.value = choices[index].id;
  open.value = false;
  nextTick(() => trigger.value?.focus());
}
function key(event: KeyboardEvent) {
  if (
    ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(
      event.key,
    )
  )
    event.preventDefault();
  if (event.key === 'ArrowDown')
    cursor.value = (cursor.value + 1) % choices.length;
  if (event.key === 'ArrowUp')
    cursor.value = (cursor.value + choices.length - 1) % choices.length;
  if (event.key === 'Home') cursor.value = 0;
  if (event.key === 'End') cursor.value = choices.length - 1;
  if (event.key === 'Enter' || event.key === ' ') select(cursor.value);
  if (event.key === 'Escape') {
    open.value = false;
    trigger.value?.focus();
  }
  if (event.key === 'Tab') open.value = false;
}
function outside(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false;
}
function blur(event: FocusEvent) {
  if (!root.value?.contains(event.relatedTarget as Node)) open.value = false;
}
onMounted(() => document.addEventListener('pointerdown', outside));
onUnmounted(() => document.removeEventListener('pointerdown', outside));
</script>
<template>
  <div ref="root" class="topic-select" @focusout="blur">
    <span id="graph-topic-label" class="field-label">知识方向</span
    ><button
      ref="trigger"
      type="button"
      class="topic-trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      aria-controls="graph-topic-options"
      aria-labelledby="graph-topic-label graph-topic-value"
      @click="open ? (open = false) : show()"
      @keydown.down.prevent="show"
      @keydown.up.prevent="show"
    >
      <span id="graph-topic-value">{{ current }}</span><svg
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </button>
    <ul
      v-if="open"
      id="graph-topic-options"
      ref="list"
      class="topic-options"
      role="listbox"
      tabindex="-1"
      aria-labelledby="graph-topic-label"
      :aria-activedescendant="`graph-topic-${cursor}`"
      @keydown="key"
    >
      <li
        v-for="(choice, i) in choices"
        :id="`graph-topic-${i}`"
        :key="choice.id"
        role="option"
        :aria-selected="value === choice.id"
        :class="{highlighted: cursor === i}"
        @pointermove="cursor = i"
        @pointerdown.prevent
        @click="select(i)"
      >
        <span>{{ choice.title }}</span><span
          v-if="value === choice.id"
          aria-hidden="true"
          >✓</span
        >
      </li>
    </ul>
  </div>
</template>
<style scoped>
.topic-select {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
}
.field-label {
  color: var(--vp-c-text-2);
  white-space: nowrap;
}
.topic-trigger {
  height: 38px;
  min-width: 166px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border: 1px solid var(--vp-c-border);
  border-radius: 7px;
  background: #101219;
  color: #e9ecf3;
  font-size: 12px;
  transition:
    border-color 0.15s,
    background 0.15s;
}
.topic-trigger:hover,
.topic-trigger[aria-expanded='true'] {
  border-color: #b9c8fa66;
  background: #151a25;
}
.topic-trigger svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: #939aaa;
  stroke-width: 1.5;
}
.topic-options {
  position: absolute;
  z-index: 20;
  top: calc(100% + 7px);
  right: 0;
  width: 200px;
  max-height: 340px;
  overflow: auto;
  margin: 0;
  padding: 5px;
  border: 1px solid #b9c8fa33;
  border-radius: 9px;
  background: #101219;
  box-shadow: 0 12px 40px #0009;
  outline: none;
  list-style: none;
}
.topic-options li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 11px;
  border-radius: 5px;
  color: #939aaa;
  cursor: pointer;
  font-size: 13px;
  line-height: 1.5;
}
.topic-options li[aria-selected='true'] {
  color: #b9c8fa;
}
.topic-options li.highlighted {
  background: #b9c8fa15;
  color: #e9ecf3;
}
.topic-trigger:focus-visible {
  outline: 2px solid #b9c8fa;
  outline-offset: 3px;
}
</style>
