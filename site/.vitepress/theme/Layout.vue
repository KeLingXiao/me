<script setup lang="ts">
import MobileOutline from './features/reader/MobileOutline.vue';
import LocalizedTime from './components/LocalizedTime.vue';
import DefaultTheme from 'vitepress/theme';
import {copyText} from './clipboard';
import {useReadingProgress} from './features/reader/use-reading-progress';
import {useReaderPreferences} from './features/reader/use-reader-preferences';
import ArticleSearch from './features/reader/ArticleSearch.vue';
import LinkPreview from './features/reader/LinkPreview.vue';
import CodeReference from './features/code/CodeReference.vue';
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
import {getArticleIndex} from './article-index';
import {data as articles} from './article-meta.data.mts';
import {topicFor, topicUrl} from '../shared/topics';
import {useLearning} from './features/reader/learning';
import SidebarEnhancements from './features/reader/SidebarEnhancements.vue';
import CodeBlockTools from './features/code/CodeBlockTools.vue';
import {useAppearanceTransition} from './features/reader/appearance';
import {createPageMotion} from './features/reader/page-motion';
const ArticleRelations = defineAsyncComponent(
  () => import('./features/reader/ArticleRelations.vue'),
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
const {size, setSize: updateSize} = useReaderPreferences();
const focus = ref(false);
const sidebarCollapsed = ref(false);

const learning = useLearning();
const bookmarks = computed(() => learning.state.value.bookmarks);

const articlesByPath = getArticleIndex(articles);
const article = computed(() => {
  const entry = articlesByPath.get(route.path);
  return entry?.topic ? entry : undefined;
});
const topic = computed(() => topicFor(route.path));
const saved = computed(() => learning.bookmarked(route.path));
const mastered = computed(() => learning.entry(route.path)?.status === 'done');
const shareMessage = ref('');
const minutes = computed(() => article.value?.minutes || 1);
const {
  outline,
  progress,
  resume,
  continueReading,
  startReading,
  measureReading,
} = useReadingProgress(article);
let ready = false;
function toggleBookmark() {
  learning.toggleBookmark(route.path, article.value?.title || page.value.title);
}
async function share() {
  shareMessage.value = (await copyText(location.href))
    ? '链接已复制'
    : '请复制浏览器地址栏中的链接';
}
function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
}
function setSize(delta: number) {
  updateSize(delta);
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
  ready = true;
  window.addEventListener('keydown', escape);
});
watch(
  () => route.path,
  () => {
    shareMessage.value = '';
    focus.value = false;
    sidebarCollapsed.value = false;
  },
  {flush: 'pre'},
);
onUnmounted(() => {
  pageMotion.stop();
  motionPreference?.removeEventListener('change', updateMotionPreference);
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
      <template #layout-top>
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
          ><LocalizedTime v-if="article.updated" :value="article.updated"
            >更新于
          </LocalizedTime>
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
        <div
          v-if="learning.storageMessage.value"
          class="learning-storage-notice"
          role="status"
        >
          <span>{{ learning.storageMessage.value }}</span>
          <button @click="learning.retryStorage">
            {{
              learning.loadStatus.value === 'failed' ? '重试读取' : '重试保存'
            }}
          </button>
        </div>
        <MobileOutline
          v-if="article && outline.length"
          :key="route.path"
          :headings="outline"
        />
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
<style>
.learning-storage-notice {
  position: fixed;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  gap: 12px;
  align-items: center;
  width: max-content;
  max-width: calc(100vw - 32px);
  padding: 12px 16px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  font-size: 14px;
}
.learning-storage-notice button {
  flex-shrink: 0;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
