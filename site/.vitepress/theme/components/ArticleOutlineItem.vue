<script setup lang="ts">
import {computed, ref, useId, watch} from 'vue';

interface Header {
  title: string;
  link: string;
  level?: number;
  children?: Header[];
}
const props = defineProps<{
  headers: Header[];
  root?: boolean;
  collapsed?: Set<string>;
}>();
const ownCollapsed = ref(new Set<string>());
const collapsed = computed(() => props.collapsed ?? ownCollapsed.value);
const id = useId();
watch(
  () => props.headers,
  () => {
    if (!props.collapsed) ownCollapsed.value = new Set();
  },
);
function toggle(link: string) {
  if (collapsed.value.has(link)) collapsed.value.delete(link);
  else collapsed.value.add(link);
}
function focusHeading(link: string) {
  const heading = document.getElementById(decodeURIComponent(link.slice(1)));
  heading?.focus({preventScroll: true});
}
</script>

<template>
  <ul
    class="VPDocOutlineItem collapsible-outline"
    :class="root ? 'root' : 'nested'"
  >
    <li
      v-for="(header, index) in headers"
      :key="header.link"
      class="outline-item"
    >
      <div class="outline-row" :data-level="header.level">
        <button
          v-if="header.children?.length"
          class="outline-toggle"
          type="button"
          :aria-label="`${collapsed.has(header.link) ? '展开' : '收起'} ${header.title}`"
          :aria-expanded="!collapsed.has(header.link)"
          :aria-controls="`${id}-children-${index}`"
          @click.stop="toggle(header.link)"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
        <span v-else class="outline-spacer" aria-hidden="true" />
        <a
          class="outline-link"
          :href="header.link"
          :title="header.title"
          @click="focusHeading(header.link)"
          >{{ header.title }}</a
        >
      </div>
      <div
        v-if="header.children?.length"
        :id="`${id}-children-${index}`"
        class="outline-children"
        :class="{'is-collapsed': collapsed.has(header.link)}"
        :inert="collapsed.has(header.link)"
        :aria-hidden="collapsed.has(header.link) || undefined"
      >
        <div class="outline-children-inner">
          <ArticleOutlineItem
            :headers="header.children"
            :collapsed="collapsed"
          />
        </div>
      </div>
    </li>
  </ul>
</template>

<style>
.collapsible-outline {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}
.collapsible-outline.nested {
  padding-left: 14px;
}
.collapsible-outline .outline-row {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  align-items: center;
  gap: 2px;
}
.collapsible-outline .outline-toggle,
.collapsible-outline .outline-spacer {
  width: 20px;
  height: 24px;
}
.collapsible-outline .outline-toggle {
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--vp-c-text-3);
  cursor: pointer;
}
.collapsible-outline .outline-toggle:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
}
.collapsible-outline .outline-toggle:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}
.collapsible-outline .outline-toggle svg {
  width: 12px;
  height: 12px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  transform: rotate(90deg);
  transition: transform 0.2s;
}
.collapsible-outline .outline-toggle[aria-expanded='false'] svg {
  transform: rotate(0);
}
.collapsible-outline .outline-link {
  display: block;
  min-width: 0;
  line-height: 32px;
  font-size: 13px;
  font-weight: 400;
  color: var(--vp-c-text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s;
}
.collapsible-outline .outline-row[data-level='1'] > .outline-link {
  font-weight: 600;
}
.collapsible-outline .outline-link:hover,
.collapsible-outline .outline-link.active,
.collapsible-outline
  .outline-item:has(> .outline-children.is-collapsed .outline-link.active)
  > .outline-row
  > .outline-link {
  color: var(--vp-c-brand-1);
}
.collapsible-outline .outline-children {
  display: grid;
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows 0.2s,
    visibility 0.2s;
}
.collapsible-outline .outline-children.is-collapsed {
  grid-template-rows: 0fr;
  visibility: hidden;
}
.collapsible-outline .outline-children-inner {
  min-height: 0;
  overflow: hidden;
}
.VPDocAsideOutline:has(.collapsible-outline) .outline-marker {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .collapsible-outline .outline-toggle svg,
  .collapsible-outline .outline-link,
  .collapsible-outline .outline-children {
    transition: none;
  }
}
</style>
