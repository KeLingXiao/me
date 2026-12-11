<script setup lang="ts">
import {computed, ref, onMounted} from 'vue';
import {withBase} from 'vitepress';
import {topics} from '../../shared/topics';
import {data} from '../page-previews.data.mts';
import {loadLearning, useLearning} from '../features/reader/learning';
import ArticleList from './ArticleList.vue';
const props = defineProps<{topic: string}>();
const current = computed(() => topics.find((t) => t.id === props.topic));
const query = ref(''),
  filter = ref('all');
const {entry, bookmarked} = useLearning();
const all = computed(() => data.filter((a) => a.topic === props.topic));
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
    <ArticleList :articles="articles" />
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
