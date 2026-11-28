<script setup lang="ts">
import { withBase } from 'vitepress'
import type { Preview } from '../page-previews.data.mts'
import { useLearning } from '../learning'
defineProps<{ articles: Preview[] }>()
const { entry } = useLearning()
</script>
<template>
  <div class="article-list">
    <a v-for="article in articles" :key="article.url" :href="withBase(article.url)" class="article-row">
      <div><h3>{{ article.title }}</h3><p>{{ article.summary }}</p></div>
      <div class="article-row-meta"><span :class="{ 'is-done': entry(article.url)?.status === 'done' }">{{ entry(article.url)?.status === 'done' ? '已掌握' : entry(article.url) ? '学习中' : article.status }}</span><span>{{ article.minutes }} 分钟</span><time v-if="article.updated" :datetime="article.updated">{{ article.updated }}</time></div>
    </a>
  </div>
</template>
