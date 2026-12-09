<script setup lang="ts">
import {withBase} from 'vitepress';
import type {Preview} from '../page-previews.data.mts';
import {useLearning} from '../features/reader/learning';
defineProps<{articles: Preview[]}>();
const {entry} = useLearning();
const updateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function formatUpdated(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : updateFormatter.format(date);
}
</script>
<template>
  <div class="article-list">
    <a
      v-for="article in articles"
      :key="article.url"
      :href="withBase(article.url)"
      class="article-row"
    >
      <div>
        <h3>{{ article.title }}</h3>
        <p v-if="article.summary">{{ article.summary }}</p>
      </div>
      <div class="article-row-meta">
        <span :class="{'is-done': entry(article.url)?.status === 'done'}">{{
          entry(article.url)?.status === 'done' ? '已掌握' : article.status
        }}</span><span>{{ article.minutes }} 分钟</span
        ><time v-if="article.updated" :datetime="article.updated">{{
          formatUpdated(article.updated)
        }}</time>
      </div>
    </a>
  </div>
</template>
