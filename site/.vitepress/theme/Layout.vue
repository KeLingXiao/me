<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import ArticleSearch from './components/ArticleSearch.vue';
import LinkPreview from './components/LinkPreview.vue';
import CodeReference from './components/CodeReference.vue';
import {useData, useRoute, withBase} from 'vitepress';
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
  defineAsyncComponent,
} from 'vue';
import {data as articles} from './article-meta.data.mts';
import {topicFor, topicUrl} from '../topics';
import {articlePath, loadLearning, useLearning} from './learning';
import SidebarEnhancements from './components/SidebarEnhancements.vue';
import CodeBlockTools from './components/CodeBlockTools.vue';
import {useAppearanceTransition} from './appearance';
import {createPageMotion} from './page-motion';
const ArticleRelations = defineAsyncComponent(
  () => import('./components/ArticleRelations.vue'),
);

const {page, isDark} = useData();
useAppearanceTransition(isDark);
const route = useRoute();
const pageMotion = createPageMotion();
let motionPreference: MediaQueryList | undefined;
function updateMotionPreference() {
  if (motionPreference?.matches) pageMotion.stop();
}
watch(
  () => route.path,
  async (path) => {
    await nextTick();
    if (!ready || path !== route.path) return;
    pageMotion.enter(
      document.querySelector<HTMLElement>('.VPContent'),
      !!motionPreference?.matches,
    );
  },
  {flush: 'post'},
);
const size = ref(16);
const focus = ref(false);
const sidebarCollapsed = ref(false);
const progress = ref(0);
const learning = useLearning();
const bookmarks = computed(() => learning.state.value.bookmarks);
const storageKey = 'interview-reader-v1';
const article = computed(() =>
  articles.find(
    (a) => a.topic && articlePath(a.url) === articlePath(route.path),
  ),
);
const topic = computed(() => topicFor(route.path));
const saved = computed(() => learning.bookmarked(route.path));
const mastered = computed(() => learning.entry(route.path)?.status === 'done');
const shareMessage = ref('');
const minutes = computed(() => article.value?.minutes || 1);
const resume = ref(0);
let activePath = '';
let positionTimer: ReturnType<typeof setTimeout> | undefined;
let ready = false;
let lastPosition = 0;
let lastHeading = '';
let scrollFrame = 0;
let headingPositions: {top: number; title: string}[] = [];
let contentBottom = 0;
let contentObserver: ResizeObserver | undefined;
function measureReading() {
  const content = document.querySelector<HTMLElement>(
    '.VPDoc .content-container',
  );
  contentBottom = content
    ? content.getBoundingClientRect().bottom + window.scrollY
    : 0;
  headingPositions = [
    ...document.querySelectorAll<HTMLElement>(
      '.VPDoc .vp-doc h2,.VPDoc .vp-doc h3',
    ),
  ].map((h) => ({
    top: h.getBoundingClientRect().top + window.scrollY,
    title: h.textContent?.replace(/\s*#$/, '').trim() || '',
  }));
  updateProgress();
}
function scheduleScroll() {
  if (!scrollFrame)
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      onScroll();
    });
}

function savePosition() {
  if (!activePath || resume.value) return;
  learning.update(activePath, progress.value, lastPosition, lastHeading);
}
function onScroll() {
  if (!activePath) return;
  updateProgress();
  lastPosition = window.scrollY;
  let low = 0,
    high = headingPositions.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (headingPositions[middle].top < window.scrollY + 160) low = middle + 1;
    else high = middle;
  }
  lastHeading = headingPositions[low - 1]?.title || '';
  clearTimeout(positionTimer);
  positionTimer = setTimeout(savePosition, 250);
}
function continueReading() {
  const position = resume.value;
  resume.value = 0;
  window.scrollTo({top: position, behavior: 'instant'});
}
function startReading() {
  resume.value = 0;
  window.scrollTo({top: 0, behavior: 'instant'});
  savePosition();
}

function persist() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({size: size.value, bookmarks: bookmarks.value}),
    );
  } catch {
    /* Reading remains available when storage is disabled. */
  }
}
function updateProgress() {
  if (!activePath) {
    contentObserver?.disconnect();
    headingPositions = [];
    progress.value = 0;
    return;
  }
  const total = contentBottom - window.innerHeight;
  progress.value =
    total <= 0
      ? 100
      : Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
}
async function trackPage() {
  await nextTick();
  if (!ready || page.value.isNotFound) return;
  activePath = article.value ? route.path : '';
  resume.value = 0;
  shareMessage.value = '';
  focus.value = false;
  sidebarCollapsed.value = false;
  lastPosition = 0;
  lastHeading = '';
  if (!activePath) {
    contentObserver?.disconnect();
    headingPositions = [];
    progress.value = 0;
    return;
  }
  learning.visit(activePath, article.value!.title);
  try {
    const position =
      learning.entry(activePath)?.position ??
      Number(localStorage.getItem('reader-position:' + activePath));
    if (Number.isFinite(position) && position > 200 && !window.location.hash)
      resume.value = position;
  } catch {}
  persist();
  contentObserver?.disconnect();
  measureReading();
  const content = document.querySelector('.VPDoc .content-container');
  if (content) {
    contentObserver = new ResizeObserver(measureReading);
    contentObserver.observe(content);
  }
}
function toggleBookmark() {
  learning.toggleBookmark(route.path, article.value?.title || page.value.title);
  persist();
}
async function share() {
  try {
    await navigator.clipboard.writeText(location.href);
    shareMessage.value = '链接已复制';
  } catch {
    shareMessage.value = '请复制浏览器地址栏中的链接';
  }
}
function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
  persist();
}
function setSize(delta: number) {
  size.value = Math.min(22, Math.max(14, size.value + delta));
  persist();
  nextTick(measureReading);
}
function top() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });
}
function escape(event: KeyboardEvent) {
  if (event.key === 'Escape') focus.value = false;
}
onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionPreference.addEventListener('change', updateMotionPreference);
  loadLearning();
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (Number.isFinite(stored.size))
      size.value = Math.max(14, Math.min(22, stored.size));
    // Keep the original expanded navigation on page entry. Collapsing is temporary.
    sidebarCollapsed.value = false;
  } catch {
    /* Ignore invalid or unavailable local storage. */
  }
  window.addEventListener('pagehide', savePosition);
  ready = true;
  trackPage();
  window.addEventListener('scroll', scheduleScroll, {passive: true});
  window.addEventListener('resize', measureReading);
  window.addEventListener('keydown', escape);
});
watch(
  () => route.path,
  () => {
    clearTimeout(positionTimer);
    savePosition();
    trackPage();
  },
  {flush: 'pre'},
);
onUnmounted(() => {
  cancelAnimationFrame(scrollFrame);
  contentObserver?.disconnect();
  pageMotion.stop();
  motionPreference?.removeEventListener('change', updateMotionPreference);
  clearTimeout(positionTimer);
  savePosition();
  window.removeEventListener('pagehide', savePosition);
  window.removeEventListener('scroll', scheduleScroll);
  window.removeEventListener('resize', measureReading);
  window.removeEventListener('keydown', escape);
});
</script>

<template>
  <div
    class="reader-shell"
    :class="{
      'home-universe': page.relativePath === 'index.md',
      'reader-focus': focus,
      'sidebar-collapsed': sidebarCollapsed,
    }"
    :style="{'--reader-size': `${size}px`}"
  >
    <DefaultTheme.Layout>
      <template #nav-bar-content-before>
        <button
          v-if="
            !page.isNotFound && !focus && page.frontmatter.sidebar !== false
          "
          class="sidebar-toggle"
          :aria-expanded="!sidebarCollapsed"
          :aria-label="sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'"
          :title="sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'"
          @click="toggleSidebar"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16" />
            <path
              class="sidebar-toggle-arrow"
              :d="sidebarCollapsed ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'"
            />
          </svg>
        </button>
      </template>
      <template #doc-before>
        <nav v-if="topic" class="learning-breadcrumb" aria-label="面包屑">
          <a :href="withBase('/')">首页</a><span>/</span
          ><a :href="withBase(topicUrl(topic.id))">{{ topic.title }}</a
          ><span>/</span
          ><span aria-current="page">{{ article?.title || page.title }}</span>
        </nav>
        <div v-if="resume" class="reader-resume" role="status">
          <span>已保存阅读位置</span
          ><button @click="continueReading">继续阅读</button
          ><button @click="startReading">从头开始</button>
        </div>
        <div v-if="article" class="reader-meta">
          <span>{{ article.status }}</span><span>约 {{ minutes }} 分钟阅读</span
          ><time v-if="article.updated" :datetime="article.updated"
            >更新于 {{ article.updated }}</time
          >
        </div>
        <p
          v-if="article?.status === '编写中' || article?.status === '草稿'"
          class="article-draft-notice"
        >
          这篇笔记仍在整理中，部分章节尚未补全。
        </p>
        <div v-if="article" class="reader-toolbar" aria-label="阅读工具">
          <div class="reader-type">
            <button
              aria-label="缩小字号"
              :disabled="size <= 14"
              @click="setSize(-1)"
            >
              A−</button
            ><span>{{ size }}</span
            ><button
              aria-label="放大字号"
              :disabled="size >= 22"
              @click="setSize(1)"
            >
              A+
            </button>
          </div>
          <button :aria-pressed="saved" @click="toggleBookmark">
            {{ saved ? '已收藏' : '收藏' }}
          </button>
          <button
            :aria-pressed="mastered"
            @click="learning.toggleDone(route.path, article.title)"
          >
            {{ mastered ? '已掌握 ✓' : '标记已掌握' }}
          </button>
          <ArticleSearch />
          <button :aria-pressed="focus" @click="focus = !focus">
            {{ focus ? '退出专注 · Esc' : '专注阅读' }}
          </button>
          <button @click="share">分享</button
          ><span v-if="shareMessage" class="share-message" role="status">{{
            shareMessage
          }}</span>
        </div>
      </template>
      <template #doc-after><ArticleRelations v-if="article" /></template>
      <template #sidebar-nav-after>
        <section class="reader-library" aria-label="个人书架">
          <h2>
            我的收藏 <span>{{ bookmarks.length }}</span>
          </h2>
          <p v-if="!bookmarks.length">暂无收藏。</p>
          <a
            v-for="item in bookmarks.slice(-8).reverse()"
            :key="item.path"
            :href="withBase(item.path + '.html')"
            >{{ item.title }}</a
          >
          <small>收藏仅保存在当前浏览器</small>
        </section>
      </template>
      <template #layout-bottom>
        <LinkPreview />
        <CodeReference />
        <SidebarEnhancements v-if="page.frontmatter.sidebar !== false" />
        <CodeBlockTools />

        <button
          v-if="progress > 10"
          class="reader-top"
          aria-label="返回顶部"
          @click="top"
        >
          ↑ <span>{{ progress }}%</span>
        </button>
        <div
          class="reader-progress"
          aria-hidden="true"
          :style="{width: `${progress}%`}"
        />
      </template>
    </DefaultTheme.Layout>
  </div>
</template>
