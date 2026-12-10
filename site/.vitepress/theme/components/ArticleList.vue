<script setup lang="ts">
import LocalizedTime from './LocalizedTime.vue';
import {withBase} from 'vitepress';
import type {Preview} from '../page-previews.data.mts';
import {useLearning} from '../features/reader/learning';
defineProps<{articles: Preview[]}>();
const {entry} = useLearning();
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
        ><LocalizedTime v-if="article.updated" :value="article.updated" />
      </div>
    </a>
  </div>
</template>
