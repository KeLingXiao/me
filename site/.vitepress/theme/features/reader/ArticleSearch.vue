<script setup lang="ts">
import {nextTick, onMounted, onUnmounted, ref, watch} from 'vue';
import {useRoute} from 'vitepress';
import {WorkerTaskClient, workerIdleMilliseconds} from '../../worker-client';
import {createTextIndex, findOffset, affectsSearchIndex} from './search-index';
import {createSearchSession} from './search-session';

const route = useRoute();
const open = ref(false);
const query = ref('');
const count = ref(0);
const searching = ref(false);
const current = ref(0);
const field = ref<HTMLInputElement>();
const trigger = ref<HTMLButtonElement>();
let ranges: Range[] = [];
const searchWorker = new WorkerTaskClient(
  () =>
    new Worker(new URL('../code/workers/search.worker.ts', import.meta.url), {
      type: 'module',
    }),
  workerIdleMilliseconds.search,
);
const searchText = createSearchSession(searchWorker.request);
let searchRequest: AbortController | undefined;
let indexVersion = 0;
let searchVersion = 0;
let index: Awaited<ReturnType<typeof createTextIndex>> | undefined;
let indexedArticle: Element | null = null;
let observer: MutationObserver | undefined;
function invalidate(records: MutationRecord[]) {
  if (!affectsSearchIndex(records)) return;
  clear();
  index = undefined;
  clearTimeout(timer);
  if (open.value && query.value.trim()) {
    searching.value = true;
    timer = setTimeout(search, 120);
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
const registry = () =>
  (CSS as typeof CSS & {highlights?: Map<string, unknown>}).highlights;
function clear() {
  searchRequest?.abort();
  ++searchVersion;
  if (typeof CSS !== 'undefined') {
    registry()?.delete('article-find');
    registry()?.delete('article-current');
  }
  searching.value = false;
  ranges = [];
  count.value = 0;
  current.value = 0;
}
async function toggle() {
  if (open.value) {
    close();
    return;
  }
  open.value = true;
  await nextTick();
  field.value?.focus();
}
function close() {
  open.value = false;
  clearTimeout(timer);
  query.value = '';
  clear();
  trigger.value?.focus();
}
function jump(delta: number) {
  if (!ranges.length) return;
  current.value =
    current.value === 0
      ? delta < 0
        ? ranges.length
        : 1
      : ((current.value - 1 + delta + ranges.length) % ranges.length) + 1;
  const range = ranges[current.value - 1];
  const Highlight = (window as any).Highlight;
  if (Highlight && registry())
    registry()!.set('article-current', new Highlight(range));
  else {
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
  const node = range.startContainer.parentElement;
  node?.scrollIntoView({block: 'center', behavior: 'instant'});
}
async function search() {
  clear();
  const version = searchVersion;
  const keyword = query.value.trim();
  const article = document.querySelector('.VPDoc .vp-doc');
  if (!keyword || !article || !open.value) return;
  searching.value = true;
  try {
    if (article !== indexedArticle) {
      observer?.disconnect();
      indexedArticle = article;
      index = undefined;
      observer = new MutationObserver(invalidate);
      observer.observe(article, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ['class', 'hidden', 'open', 'style', 'aria-hidden'],
      });
    }
    if (!index) {
      const built = await createTextIndex(
        article,
        () => version === searchVersion && open.value,
      );
      if (!built || version !== searchVersion || !open.value) return;
      index = built;
      ++indexVersion;
    }
    const {nodes, text} = index;
    const pattern = new RegExp(
      keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'gi',
    );
    const localMatches = () => {
      const matches: number[][] = [];
      for (const match of text.matchAll(pattern)) {
        matches.push([match.index!, match.index! + match[0].length]);
        if (matches.length === 500) break;
      }
      return matches;
    };
    let offsets: number[][];
    const request = new AbortController();
    searchRequest = request;
    try {
      offsets =
        text.length > 50_000
          ? await searchText(
              {version: indexVersion, text, keyword},
              request.signal,
            )
          : localMatches();
    } catch {
      if (version !== searchVersion) return;
      offsets = localMatches();
    }
    if (version !== searchVersion || !open.value) return;
    const found: Range[] = [];
    let deadline = performance.now() + 4;
    for (const [start, end] of offsets) {
      if (
        found.length &&
        (found.length % 64 === 0 || performance.now() >= deadline)
      ) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (version !== searchVersion || !open.value) return;
        deadline = performance.now() + 4;
      }
      const first = findOffset(nodes, start);
      const last = findOffset(nodes, end, true);
      if (!first || !last) continue;
      const range = document.createRange();
      range.setStart(first.node, start - first.start);
      range.setEnd(last.node, end - last.start);
      found.push(range);
      if (found.length >= 500) break;
    }
    ranges = found;
    count.value = ranges.length;
    const Highlight = (window as any).Highlight;
    if (Highlight && registry())
      registry()!.set('article-find', new Highlight(...ranges));
  } finally {
    if (version === searchVersion) searching.value = false;
  }
}
function keyboard(event: KeyboardEvent) {
  if (event.altKey && event.key.toLowerCase() === 'f') {
    event.preventDefault();
    toggle();
  }
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close();
  }
}
watch(query, () => {
  clear();
  clearTimeout(timer);
  if (open.value && query.value.trim()) {
    searching.value = true;
    timer = setTimeout(search, 120);
  }
});
watch(
  () => route.path,
  () => {
    observer?.disconnect();
    indexedArticle = null;
    index = undefined;
    open.value = false;
    query.value = '';
    clearTimeout(timer);
    clear();
  },
);
onMounted(() => window.addEventListener('keydown', keyboard));
onUnmounted(() => {
  observer?.disconnect();
  searchWorker.dispose();
  clearTimeout(timer);
  clear();
  window.removeEventListener('keydown', keyboard);
});
</script>

<template>
  <button
    ref="trigger"
    :aria-expanded="open"
    aria-controls="article-search-panel"
    title="搜索本文（Alt + F）"
    @click="toggle"
  >
    搜索本文
  </button>
  <section
    v-if="open"
    id="article-search-panel"
    class="article-search"
    aria-label="文章内搜索"
  >
    <div class="article-search-row">
      <input
        ref="field"
        v-model="query"
        type="search"
        aria-label="文章内关键词"
        placeholder="在本文中查找…"
        @keydown.enter.prevent="jump($event.shiftKey ? -1 : 1)"
      />
      <span role="status">{{
        searching
          ? '搜索中…'
          : count
            ? `${current}/${count}${count === 500 ? '+' : ''}`
            : query.trim()
              ? '无匹配'
              : '0/0'
      }}</span>
      <button
        :disabled="!count"
        aria-label="上一个匹配"
        title="上一个（Shift + Enter）"
        @click="jump(-1)"
      >
        ↑
      </button>
      <button
        :disabled="!count"
        aria-label="下一个匹配"
        title="下一个（Enter）"
        @click="jump(1)"
      >
        ↓
      </button>
      <button aria-label="关闭文章搜索" title="关闭（Esc）" @click="close">
        ×
      </button>
    </div>
    <small>仅搜索当前文章 · Enter 跳转匹配 · 搜索全站请用顶部“搜索本站”</small>
  </section>
</template>
