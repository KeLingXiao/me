<script setup lang="ts">
import {ref, useId} from 'vue';
import {fileName} from '../../../shared/file-path';
const props = defineProps<{labels: string[]; languages: string[]}>();
const active = ref(0);
const id = useId();
function keyboard(event: KeyboardEvent, index: number) {
  let next = index;
  if (event.key === 'ArrowRight') next = (index + 1) % props.labels.length;
  else if (event.key === 'ArrowLeft')
    next = (index + props.labels.length - 1) % props.labels.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = props.labels.length - 1;
  else return;
  event.preventDefault();
  active.value = next;
  (event.currentTarget as HTMLElement).parentElement
    ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    [next]?.focus();
}
</script>
<template>
  <div class="code-file-tabs">
    <div class="code-file-header">
      <div
        class="code-file-selectors"
        role="tablist"
        aria-label="代码语言与文件"
      >
        <button
          v-for="(label, index) in labels"
          :id="`${id}-tab-${index}`"
          :key="index"
          type="button"
          role="tab"
          :aria-selected="active === index"
          :aria-controls="`${id}-panel-${index}`"
          :tabindex="active === index ? 0 : -1"
          :title="label"
          @click="active = index"
          @keydown="keyboard($event, index)"
        >
          {{ fileName(label) }}
        </button>
      </div>
      <span v-if="labels.length > 1" class="code-file-language">{{
        languages[active]
      }}</span>
    </div>
    <div
      v-for="(_, index) in labels"
      :id="`${id}-panel-${index}`"
      :key="index"
      v-show="active === index"
      role="tabpanel"
      :aria-labelledby="`${id}-tab-${index}`"
      tabindex="0"
    >
      <slot :name="`file${index}`" />
    </div>
  </div>
</template>
<style>
.vp-doc .code-file-tabs {
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
  background: var(--vp-code-block-bg);
}
.code-file-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.code-file-selectors {
  display: flex;
  overflow-x: auto;
  min-width: 0;
  flex: 1;
}
.code-file-selectors button {
  flex-shrink: 0;
  padding: 11px 16px;
  border-bottom: 2px solid transparent;
  color: var(--vp-c-text-2);
  font: 13px/1.5 var(--vp-font-family-mono);
  white-space: nowrap;
}
.code-file-selectors button[aria-selected='true'],
.code-file-selectors button[aria-pressed='true'] {
  color: var(--vp-c-brand-1);
  border-bottom-color: var(--vp-c-brand-1);
  background: var(--vp-code-block-bg);
}
.code-file-selectors button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -3px;
}
.code-file-language {
  padding: 0 14px;
  font: 12px var(--vp-font-family-mono);
  color: var(--vp-c-text-3);
}
.vp-doc .code-file-tabs div[class*='language-'] {
  margin: 0;
  border-radius: 0;
}
.code-file-tabs .lang {
  display: none;
}
.vp-code-group .code-file-tabs {
  padding: 0;
}
.vp-code-group .code-file-tabs div[class*='language-'] {
  display: block;
}
</style>
