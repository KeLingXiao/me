<script setup lang="ts">
import {computed, ref, onMounted} from 'vue';
import {withBase} from 'vitepress';
import {topics} from '../../shared/topics';
import {getArticleIndex} from '../article-index';
import {data} from '../page-previews.data.mts';
import {loadLearning, useLearning} from '../features/reader/learning';
import ArticleList from './ArticleList.vue';
import {articleSource, displayTitle} from '../../shared/article-order';
import {groupTopicArticles} from '../../shared/topic-sections';
const props = defineProps<{topic: string}>();
const current = computed(() => topics.find((t) => t.id === props.topic));
const query = ref(''),
  filter = ref('all');
const {entry, bookmarked} = useLearning();
const articlesByPath = getArticleIndex(data);
const all = computed(() => articlesByPath.byTopic.get(props.topic) || []);
const articles = computed(() =>
  all.value.filter(
    (a) =>
      (a.title + a.summary).toLowerCase().includes(query.value.toLowerCase()) &&
      (filter.value === 'all' ||
        (filter.value === 'saved'
          ? bookmarked(a.url)
          : filter.value === 'new'
            ? !entry(a.url)
            : entry(a.url)?.status === filter.value)),
  ),
);
const sections = computed(() =>
  groupTopicArticles(
    props.topic,
    articles.value.map((article) => ({
      ...article,
      source: articleSource(article.url),
    })),
  ),
);
onMounted(loadLearning);
</script>
<template>
  <main v-if="current" class="learning-page topic-overview">
    <nav class="learning-breadcrumb" aria-label="面包屑">
      <a :href="withBase('/')">首页</a><span>/</span
      ><span>{{ current.title }}</span>
    </nav>
    <div class="eyebrow">知识体系 / {{ all.length }} 篇笔记</div>
    <h1>{{ current.title }}</h1>
    <p class="page-intro">{{ current.description }}</p>
    <a class="text-link" :href="withBase('/notes/路线')">查看相关学习路线</a>
    <div class="collection-tools">
      <label class="collection-search"
        ><span class="sr-only">筛选当前主题的文章</span
        ><input
          v-model="query"
          type="search"
          placeholder="搜索当前主题…" /></label
      ><label
        ><span class="sr-only">学习状态</span
        ><select v-model="filter">
          <option value="all">全部文章</option>
          <option value="new">未学习</option>
          <option value="done">已掌握</option>
          <option value="saved">已收藏</option>
        </select></label
      ><span class="muted" role="status">{{ articles.length }} 篇</span>
    </div>
    <section
      v-for="section in sections"
      :key="section.title"
      class="topic-section"
    >
      <h2>{{ section.title }}</h2>
      <div v-for="group in section.groups" :key="group.directory">
        <h3 v-if="section.groups.length > 1">
          {{ displayTitle(group.directory.split('/').at(-1) || '') }}
        </h3>
        <ArticleList :articles="group.articles" />
      </div>
    </section>
    <div v-if="!articles.length" class="empty-state">
      <h2>没有符合条件的文章</h2>
      <p>试试其他关键词，或切换学习状态。</p>
      <button
        class="secondary-action"
        @click="
          query = '';
          filter = 'all';
        "
      >
        查看全部文章
      </button>
    </div>
  </main>
</template>

<style scoped>
.topic-section {
  margin-top: 32px;
}
.topic-section > h2 {
  font-size: 20px;
  margin-bottom: 12px;
}
.topic-section h3 {
  font-size: 15px;
  margin: 20px 0 8px;
  color: var(--vp-c-text-2);
}
</style>
