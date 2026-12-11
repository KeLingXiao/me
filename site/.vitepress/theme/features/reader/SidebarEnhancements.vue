<script setup lang="ts">
import {nextTick, onMounted, onUnmounted, ref, watch} from 'vue';
import {useRoute} from 'vitepress';
import {articlePath, useLearning} from './learning';
const route = useRoute();
const {state, entry, bookmarked} = useLearning();
const width = ref(264);
let sidebar: HTMLElement | null = null;
let collapsed: Record<string, boolean> = {};
let observer: MutationObserver | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let dragging = false;
let widthFrame = 0;
let pendingWidth: number | undefined;
function flushWidth() {
  cancelAnimationFrame(widthFrame);
  widthFrame = 0;
  if (pendingWidth !== undefined) changeWidth(pendingWidth);
  pendingWidth = undefined;
}
const groupName = (el: Element) =>
  el.querySelector(':scope > .item')?.textContent?.trim() || '';
function save() {
  try {
    localStorage.setItem(
      'cs-sidebar-v1',
      JSON.stringify({width: width.value, collapsed}),
    );
  } catch {}
}
function changeWidth(value: number) {
  const next = Math.max(240, Math.min(340, value));
  if (next === width.value) return;
  width.value = next;
  document.documentElement.style.setProperty(
    '--vp-sidebar-width',
    `${width.value}px`,
  );
}
function move(event: PointerEvent) {
  if (!dragging) return;
  pendingWidth = event.clientX;
  if (!widthFrame) widthFrame = requestAnimationFrame(flushWidth);
}
function stop() {
  if (dragging) {
    flushWidth();
    dragging = false;
    document.body.classList.remove('resizing-sidebar');
    save();
  }
}
function begin(event: PointerEvent) {
  if (event.button !== 0) return;
  dragging = true;
  document.body.classList.add('resizing-sidebar');
  event.preventDefault();
}
function keyboard(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    changeWidth(width.value + (event.key === 'ArrowRight' ? 8 : -8));
    save();
  }
}
function annotate() {
  sidebar?.querySelectorAll<HTMLAnchorElement>('a.link').forEach((link) => {
    const path = articlePath(new URL(link.href).pathname);
    const status = entry(path)?.status || '';
    if (link.dataset.learning !== status) link.dataset.learning = status;
    const saved = bookmarked(path) ? 'true' : 'false';
    if (link.dataset.saved !== saved) link.dataset.saved = saved;
  });
}
function remember(event: Event) {
  const group = (event.target as Element).closest('.VPSidebarItem.collapsible');
  if (!group || !(event.target as Element).closest('.item')) return;
  nextTick(() => {
    collapsed[groupName(group)] = group.classList.contains('collapsed');
    save();
  });
}
async function sync() {
  await nextTick();
  sidebar = document.querySelector('.VPSidebar');
  sidebar?.removeEventListener('click', remember);
  sidebar?.removeEventListener('keydown', remember);
  sidebar?.addEventListener('click', remember);
  sidebar?.addEventListener('keydown', remember);
  sidebar
    ?.querySelectorAll<HTMLElement>('.VPSidebarItem.collapsible')
    .forEach((group) => {
      const name = groupName(group);
      const mustOpen = !!group.querySelector('.is-active');
      const shouldCollapse = mustOpen ? false : collapsed[name];
      if (
        typeof shouldCollapse === 'boolean' &&
        group.classList.contains('collapsed') !== shouldCollapse
      )
        group.querySelector<HTMLElement>(':scope > .item .caret')?.click();
    });
  await nextTick();
  const active = sidebar?.querySelector<HTMLElement>('.is-active > .item');
  if (active && sidebar) {
    const item = active.getBoundingClientRect(),
      bounds = sidebar.getBoundingClientRect();
    if (item.top < bounds.top + 32 || item.bottom > bounds.bottom - 32)
      sidebar.scrollTop += item.top - bounds.top - bounds.height / 2;
  }
  annotate();
  observer?.disconnect();
  if (sidebar) observer?.observe(sidebar, {childList: true, subtree: true});
}
onMounted(() => {
  try {
    const stored = JSON.parse(localStorage.getItem('cs-sidebar-v1') || '{}');
    if (Number.isFinite(stored.width)) changeWidth(stored.width);
    if (stored.collapsed && typeof stored.collapsed === 'object')
      collapsed = stored.collapsed;
  } catch {}
  observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(annotate, 80);
  });
  sync();
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
});
watch(() => route.path, sync, {flush: 'post'});
watch(
  () => [
    state.value.bookmarks.map((item) => item.path).join('\n'),
    state.value.entries
      .filter((item) => item.status === 'done')
      .map((item) => item.path)
      .join('\n'),
  ],
  annotate,
);
onUnmounted(() => {
  stop();
  clearTimeout(timer);
  observer?.disconnect();
  sidebar?.removeEventListener('click', remember);
  sidebar?.removeEventListener('keydown', remember);
  window.removeEventListener('pointermove', move);
  window.removeEventListener('pointerup', stop);
  window.removeEventListener('pointercancel', stop);
  document.documentElement.style.removeProperty('--vp-sidebar-width');
});
</script>
<template>
  <div
    class="sidebar-resizer"
    role="separator"
    aria-label="调整侧边栏宽度，使用左右方向键"
    aria-orientation="vertical"
    :aria-valuenow="width"
    :aria-valuemin="240"
    :aria-valuemax="340"
    tabindex="0"
    @pointerdown="begin"
    @keydown="keyboard"
  />
</template>
