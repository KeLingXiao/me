<script setup lang="ts">
import {computed} from 'vue';
import {useRoute, withBase} from 'vitepress';
import {data} from '../../graph.data.mts';
import {articlePath} from './learning';
import {getRelationIndex} from '../../article-index';
const route = useRoute();
const current = computed(() => articlePath(route.path));
const relations = getRelationIndex(data.nodes, data.edges);
const groups = computed(() => relations.get(current.value));
</script>
<template>
  <section v-if="groups.length" class="article-relations" aria-label="关联知识">
    <h2>连接这些知识</h2>
    <div v-for="group in groups" :key="group.title">
      <h3>{{ group.title }}</h3>
      <a
        v-for="article in group.articles"
        :key="article.id"
        :href="withBase(article.url)"
        >{{ article.title }}</a
      >
    </div>
    <a
      class="text-link"
      :href="withBase('/graph') + '?article=' + encodeURIComponent(current)"
      >在图谱中查看本文的关联</a
    >
  </section>
</template>
