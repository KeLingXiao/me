<script setup lang="ts">
import {computed, ref, onMounted, onUnmounted, watch, nextTick} from 'vue';
import {useRoute, useData} from 'vitepress';
import HighlightedEditor from './HighlightedEditor.vue';
import {codeReferenceFromUrl, type CodeSource} from '../links';
import {loadCode} from '../payload-client';
const route = useRoute();
const {site} = useData();
const opened = ref(false);
const entry = ref<CodeSource>();
const activeFile = ref(0);
const codeFiles = computed(() =>
  entry.value ? [entry.value, ...(entry.value.dependencies || [])] : [],
);
const currentFile = computed(() => codeFiles.value[activeFile.value]);
const fileDrafts = new Map<string, string>();
function selectFile(index: number) {
  if (currentFile.value) fileDrafts.set(currentFile.value.path, draft.value);
  activeFile.value = index;
  const file = currentFile.value;
  draft.value = file ? (fileDrafts.get(file.path) ?? file.source) : '';
}
const draft = ref('');
const lineCount = computed(() => draft.value.split('\n').length);
const loading = ref(false);
const error = ref('');
const copied = ref('复制代码');
const panel = ref<HTMLElement>();
const resizeHandle = ref<HTMLElement>();
const panelWidth = ref(46);
const minPanelWidth = ref(25);
const maxPanelWidth = ref(75);
const resizing = ref(false);
const widthStorageKey = 'code-panel-width-v1';
const sourceHref = ref('');
let trigger: HTMLAnchorElement | null = null;
let serial = 0;
let resizePointer: number | undefined;
let resizeOffset = 0;

function applyPanelWidth(value: number) {
  panelWidth.value = Math.max(
    minPanelWidth.value,
    Math.min(maxPanelWidth.value, value),
  );
  document.documentElement.style.setProperty(
    '--code-panel-width',
    `${panelWidth.value}%`,
  );
}
function savePanelWidth() {
  try {
    localStorage.setItem(widthStorageKey, String(panelWidth.value));
  } catch {}
}
function stopResize() {
  if (resizePointer === undefined) return;
  const pointer = resizePointer;
  resizePointer = undefined;
  resizing.value = false;
  document.documentElement.classList.remove('code-panel-resizing');
  if (resizeHandle.value?.hasPointerCapture(pointer))
    resizeHandle.value.releasePointerCapture(pointer);
  savePanelWidth();
}
function syncPanelWidth() {
  stopResize();
  const viewport = document.documentElement.clientWidth;
  if (viewport < 960) return;
  minPanelWidth.value = Math.max(25, (320 / viewport) * 100);
  maxPanelWidth.value = Math.min(75, 100 - (360 / viewport) * 100);
  applyPanelWidth(panelWidth.value);
}
function startResize(event: PointerEvent) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    resizePointer !== undefined ||
    document.documentElement.clientWidth < 960 ||
    !panel.value ||
    !resizeHandle.value
  )
    return;
  event.preventDefault();
  resizeHandle.value.focus({preventScroll: true});
  resizeOffset = event.clientX - panel.value.getBoundingClientRect().left;
  resizeHandle.value.setPointerCapture(event.pointerId);
  resizePointer = event.pointerId;
  resizing.value = true;
  document.documentElement.classList.add('code-panel-resizing');
}
function moveResize(event: PointerEvent) {
  if (event.pointerId !== resizePointer) return;
  event.preventDefault();
  const viewport = document.documentElement.clientWidth;
  applyPanelWidth(((viewport - event.clientX + resizeOffset) / viewport) * 100);
}
function endResize(event: PointerEvent) {
  if (event.pointerId === resizePointer) stopResize();
}
function resetPanelWidth() {
  applyPanelWidth(46);
  savePanelWidth();
}
function resizeKeyboard(event: KeyboardEvent) {
  const step = event.shiftKey ? 5 : 1;
  let value: number;
  switch (event.key) {
    case 'ArrowLeft':
      value = panelWidth.value + step;
      break;
    case 'ArrowRight':
      value = panelWidth.value - step;
      break;
    case 'Home':
      value = minPanelWidth.value;
      break;
    case 'End':
      value = maxPanelWidth.value;
      break;
    case 'Enter':
      value = 46;
      break;
    default:
      return;
  }
  event.preventDefault();
  applyPanelWidth(value);
  savePanelWidth();
}
function close(restoreFocus = true, updateUrl = true) {
  stopResize();
  serial++;
  opened.value = false;
  document.documentElement.classList.remove('code-panel-open');
  if (updateUrl) {
    const url = new URL(location.href);
    if (url.searchParams.has('code')) {
      for (const name of ['code', 'symbol', 'run'])
        url.searchParams.delete(name);
      history.replaceState(history.state, '', url);
    }
  }
  if (restoreFocus) trigger?.focus({preventScroll: true});
}
async function open(url: URL, link?: HTMLAnchorElement, updateUrl = true) {
  const source = codeReferenceFromUrl(url, site.value.base);
  if (!source) return;
  const request = ++serial;
  trigger = link || null;
  entry.value = undefined;
  loading.value = true;
  error.value = '';
  copied.value = '复制代码';
  sourceHref.value = url.href;
  opened.value = true;
  document.documentElement.classList.add('code-panel-open');
  if (updateUrl) {
    const current = new URL(location.href);
    current.searchParams.set('code', source);
    current.searchParams.delete('run');
    const symbol = url.searchParams.get('symbol');
    if (symbol) current.searchParams.set('symbol', symbol);
    else current.searchParams.delete('symbol');
    history.replaceState(history.state, '', current);
  }
  await nextTick();
  panel.value?.focus({preventScroll: true});
  try {
    const code = await loadCode(source);
    if (request !== serial) return;
    if (!code) throw new Error('未找到这份源码，请检查文章中的代码路径。');
    entry.value = code;
    activeFile.value = 0;
    fileDrafts.clear();
    draft.value = code.source;
    loading.value = false;
    await nextTick();
    const symbol = url.searchParams.get('symbol');
    if (symbol) {
      const field = panel.value?.querySelector('textarea');
      const position = field?.value.indexOf(symbol) ?? -1;
      if (field && position >= 0) {
        field.setSelectionRange(position, position + symbol.length);
        field.scrollTop = Math.max(
          0,
          (field.value.slice(0, position).split('\n').length - 3) * 24,
        );
        field.dispatchEvent(new Event('scroll'));
      }
    }
  } catch (cause) {
    if (request !== serial) return;
    loading.value = false;
    error.value =
      cause instanceof Error ? cause.message : '代码暂时无法加载，请稍后重试。';
  }
}
function click(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  )
    return;
  const link = event.target.closest<HTMLAnchorElement>(
    'a[data-code-source], .vp-doc a[href]',
  );
  if (!link || link.target === '_blank') return;
  const url = new URL(link.href);
  if (
    url.origin !== location.origin ||
    !codeReferenceFromUrl(url, site.value.base)
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  document.dispatchEvent(new CustomEvent('reference-preview-close'));
  open(url, link);
}
async function copy() {
  try {
    await navigator.clipboard.writeText(draft.value);
    copied.value = '已复制';
  } catch {
    copied.value = '复制失败，请手动选择';
  }
}
function reset() {
  draft.value = currentFile.value?.source || '';
  copied.value = '复制代码';
}
function key(event: KeyboardEvent) {
  if (
    event.key === 'Escape' &&
    opened.value &&
    !document.querySelector('.link-preview')
  ) {
    event.stopPropagation();
    close();
  }
}
function syncUrl() {
  const url = new URL(location.href);
  if (codeReferenceFromUrl(url, site.value.base)) open(url, undefined, false);
  else if (opened.value) close(false, false);
}
watch(
  () => route.path,
  () => {
    close(false, false);
    nextTick(syncUrl);
  },
);
watch(draft, () => {
  copied.value = '复制代码';
});
onMounted(() => {
  try {
    const stored = Number(localStorage.getItem(widthStorageKey));
    if (Number.isFinite(stored) && stored >= 25 && stored <= 75)
      panelWidth.value = stored;
  } catch {}
  syncPanelWidth();
  document.addEventListener('click', click, true);
  document.addEventListener('keydown', key, true);
  window.addEventListener('popstate', syncUrl);
  window.addEventListener('resize', syncPanelWidth);
  window.addEventListener('blur', stopResize);
  syncUrl();
});
onUnmounted(() => {
  close(false, false);
  document.removeEventListener('click', click, true);
  document.removeEventListener('keydown', key, true);
  window.removeEventListener('popstate', syncUrl);
  window.removeEventListener('resize', syncPanelWidth);
  window.removeEventListener('blur', stopResize);
  document.documentElement.style.removeProperty('--code-panel-width');
});
</script>
<template>
  <aside
    v-if="opened"
    id="code-reader-panel"
    ref="panel"
    class="code-reader"
    role="region"
    aria-labelledby="code-reader-title"
    tabindex="-1"
  >
    <div
      ref="resizeHandle"
      class="code-reader-resizer"
      :class="{'is-resizing': resizing}"
      role="separator"
      aria-label="调整编辑器与文章宽度"
      aria-orientation="vertical"
      aria-controls="code-reader-panel"
      :aria-valuemin="Math.round(minPanelWidth)"
      :aria-valuemax="Math.round(maxPanelWidth)"
      :aria-valuenow="Math.round(panelWidth)"
      :aria-valuetext="`编辑器宽度 ${Math.round(panelWidth)}%`"
      tabindex="0"
      title="左右拖动调整宽度 · 方向键微调 · 双击或 Enter 恢复默认"
      @pointerdown="startResize"
      @pointermove="moveResize"
      @pointerup="endResize"
      @pointercancel="endResize"
      @lostpointercapture="endResize"
      @keydown="resizeKeyboard"
      @dblclick="resetPanelWidth"
    />
    <header class="code-reader-header">
      <div class="code-reader-heading">
        <span class="reference-icon" aria-hidden="true">{ }</span>
        <h2 id="code-reader-title">{{ entry?.name || '加载源码' }}</h2>
      </div>
      <button
        class="reference-button reference-close"
        @click="close()"
        aria-label="关闭代码面板"
        title="关闭 · Esc"
      >
        ×
      </button>
    </header>
    <div v-if="entry" class="code-reader-toolbar">
      <span class="reference-path" :title="currentFile?.path">{{
        currentFile?.path
      }}</span>
      <nav class="code-reader-actions" aria-label="代码工具">
        <button class="reference-button" @click="reset">恢复源码</button
        ><button class="reference-button" @click="copy">{{ copied }}</button>
      </nav>
    </div>
    <div v-if="loading" class="code-reader-message" role="status">
      正在读取源码…
    </div>
    <div v-else-if="error" class="code-reader-message" role="alert">
      <p>{{ error }}</p>
      <button class="reference-button" @click="open(new URL(sourceHref))">
        重试
      </button>
    </div>
    <div v-else-if="entry" class="code-reader-body">
      <nav class="code-file-selectors" aria-label="源码文件">
        <button
          v-for="(file, index) in codeFiles"
          :key="file.path"
          :aria-pressed="activeFile === index"
          :title="file.path"
          @click="selectFile(index)"
        >
          {{ file.name.split(/[\\/]/).pop() }}
        </button>
      </nav>
      <HighlightedEditor
        :key="currentFile?.path"
        v-model="draft"
        :language="currentFile?.language"
      />
    </div>
    <footer v-if="entry" class="code-reader-status">
      <span>{{ currentFile?.language }} · {{ lineCount }} 行</span
      ><span>Tab 缩进 · 修改不会写回仓库</span>
    </footer>
  </aside>
</template>
<style>
.code-reader {
  position: fixed;
  right: 0;
  top: var(--vp-nav-height, 64px);
  bottom: 0;
  width: var(--code-panel-width, 46%);
  z-index: 40;
  background: var(--vp-c-bg-alt);
  border-left: 1px solid var(--vp-c-divider);
  display: flex;
  flex-direction: column;
  outline: none;
  min-width: 0;
}
.code-reader:focus-visible {
  outline: none;
}
.code-reader-resizer {
  position: absolute;
  left: -5px;
  top: 0;
  bottom: 0;
  width: 10px;
  z-index: 1;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}
.code-reader-resizer::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: transparent;
  transition: background 0.15s;
}
.code-reader-resizer::after {
  content: '';
  position: absolute;
  left: 2px;
  top: 50%;
  width: 6px;
  height: 32px;
  transform: translateY(-50%);
  border-radius: 3px;
  background: var(--vp-c-text-3);
  opacity: 0.5;
  transition:
    background 0.15s,
    opacity 0.15s;
}
.code-reader-resizer:hover::before,
.code-reader-resizer:focus-visible::before,
.code-reader-resizer.is-resizing::before {
  background: var(--vp-c-brand-1);
}
.code-reader-resizer:hover::after,
.code-reader-resizer:focus-visible::after,
.code-reader-resizer.is-resizing::after {
  background: var(--vp-c-brand-1);
  opacity: 1;
}
.code-panel-resizing,
.code-panel-resizing * {
  cursor: col-resize !important;
  user-select: none !important;
}
.code-panel-resizing iframe {
  pointer-events: none;
}
.code-reader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  padding: 0 12px 0 0;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}
.code-reader-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 10px 16px;
  border-top: 2px solid var(--vp-c-brand-1);
  border-right: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.code-reader-heading .reference-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}
.code-reader-heading h2 {
  font: 500 13px/24px var(--vp-font-family-mono);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.code-reader-header .reference-close {
  flex-shrink: 0;
  min-width: 28px;
  min-height: 28px;
  padding: 2px;
  border-color: transparent;
  background: transparent;
  font-size: 20px;
}
.code-reader-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  min-height: 42px;
  padding: 6px 12px 6px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.reference-path {
  flex: 1;
  min-width: 100px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font: 11px/1.6 var(--vp-font-family-mono);
  color: var(--vp-c-text-3);
}
.code-reader-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.code-reader-actions .reference-button {
  min-height: 26px;
  padding: 3px 8px;
  font-size: 11px;
}
.code-reader-body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
}
.code-reader-body .highlight-editor {
  flex: 1;
  height: auto;
  min-height: 0;
  border: 0;
  border-radius: 0;
  overflow: hidden;
}
.code-reader-body > .code-file-selectors {
  flex: 0 0 auto;
  border-bottom: 1px solid var(--vp-c-divider);
}
.code-reader-body > small {
  flex-shrink: 0;
  padding: 4px 16px;
  font-size: 11px;
  color: var(--vp-c-text-2);
}
.code-reader-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  flex-wrap: wrap;
  padding: 5px 12px;
  border-top: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  font-size: 10px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
.code-reader-message {
  padding: 32px 24px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  line-height: 1.8;
}
.code-reader-message button {
  margin-top: 12px;
}
@media (min-width: 960px) {
  .code-panel-open .reader-shell .VPSidebar,
  .code-panel-open .reader-shell .sidebar-resizer {
    display: none !important;
  }
  .code-panel-open .reader-shell .VPContent,
  .code-panel-open .reader-shell .VPContent.has-sidebar {
    width: calc(100% - var(--code-panel-width, 46%));
    margin-left: 0;
    margin-right: var(--code-panel-width, 46%);
    padding-left: 0;
    padding-right: 0;
    transition: none;
  }
  .code-panel-open .reader-shell .VPDoc .aside {
    display: none;
  }
  .code-panel-open .reader-shell .VPDoc {
    padding: 32px clamp(24px, 3vw, 56px) 80px;
  }
  .code-panel-open .reader-shell .VPDoc .container {
    display: block;
    width: 100%;
    max-width: none;
    margin: 0;
  }
  .code-panel-open .reader-shell .VPDoc .content {
    width: 100%;
    min-width: 0;
    max-width: none;
    padding: 0;
    margin: 0;
  }
  .code-panel-open .reader-shell .VPDoc .content-container {
    width: 100%;
    max-width: none !important;
    margin: 0;
  }
  .code-panel-open .reader-shell .sidebar-toggle {
    display: none;
  }
  .code-panel-open .reader-shell .reader-top {
    right: calc(var(--code-panel-width, 46%) + 24px);
  }
}
@media (max-width: 959px) {
  .code-reader {
    top: 18dvh;
    width: 100%;
    border-left: 0;
    border-top: 1px solid var(--vp-c-divider);
    z-index: 60;
    box-shadow: 0 -12px 40px #0002;
  }
  .code-reader-resizer {
    display: none;
  }
}
@media (max-width: 479px) {
  .code-reader-toolbar {
    flex-wrap: wrap;
    gap: 6px;
  }
  .code-reader-toolbar .reference-path {
    flex-basis: 100%;
  }
  .code-reader-actions {
    margin-left: auto;
  }
}
</style>
