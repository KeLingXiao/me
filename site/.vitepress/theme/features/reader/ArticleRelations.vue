<script setup lang="ts">
import {computed} from 'vue';
import {useRoute, withBase} from 'vitepress';
import {data} from '../../graph.data.mts';
import {articlePath} from './learning';
const route = useRoute();
const current = computed(() => articlePath(route.path));
const groups = computed(() =>
  [
    {
      title: '文中引用',
      ids: data.edges
        .filter((e) => e.from === current.value && e.kind === 'reference')
        .map((e) => e.to),
    },
    {
      title: '哪些文章引用了本文',
      ids: data.edges
        .filter((e) => e.to === current.value && e.kind === 'reference')
        .map((e) => e.from),
    },
    {
      title: '路线建议先学',
      ids: data.edges
        .filter((e) => e.to === current.value && e.kind === 'prerequisite')
        .map((e) => e.from),
    },
    {
      title: '路线建议接着学',
      ids: data.edges
        .filter((e) => e.from === current.value && e.kind === 'prerequisite')
        .map((e) => e.to),
    },
  ]
    .map((group) => ({
      title: group.title,
      articles: data.nodes.filter((n) => group.ids.includes(n.id)),
    }))
    .filter((g) => g.articles.length),
);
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
