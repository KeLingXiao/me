<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { roadmaps } from '../roadmaps'
import { data } from '../page-previews.data.mts'
import { articlePath, loadLearning, useLearning } from '../learning'
const direction = ref('frontend')
const { entry, toggleDone } = useLearning()
const current = computed(() => roadmaps.find(r => r.id === direction.value)!)
const stages = computed(() => current.value.stages.map(stage => ({ ...stage, articles: stage.sources.map(source => data.find(a => articlePath(a.url) === '/notes/' + source)).filter((a): a is NonNullable<typeof a> => !!a) })))
const done = computed(() => stages.value.filter(s => s.articles.length && s.articles.every(a => entry(a.url)?.status === 'done')).length)
onMounted(() => { loadLearning(); const id = new URLSearchParams(location.search).get('track'); if (roadmaps.some(r => r.id === id)) direction.value = id! })
</script>
<template>
  <section class="roadmap" aria-label="开发者学习路线">
    <p class="page-intro">选择一个方向，从基础到实践逐步推进。每个阶段都连接站内真实笔记，完成阅读后，用实践检验掌握程度。</p>
    <div class="segmented-control" role="group" aria-label="学习方向"><button v-for="r in roadmaps" :key="r.id" :aria-pressed="direction === r.id" @click="direction = r.id">{{ r.title }}</button></div>
    <div class="roadmap-summary"><div><strong>{{ current.title }}</strong><p>{{ current.description }}</p></div><span role="status">{{ done }} / {{ stages.length }} 阶段已掌握</span></div><div class="learning-progress"><span :style="{ width: `${done / stages.length * 100}%` }" /></div>
    <ol class="roadmap-stages"><li v-for="(stage, index) in stages" :key="current.id + stage.title" class="roadmap-stage" :class="{ 'stage-done': stage.articles.length && stage.articles.every(a => entry(a.url)?.status === 'done') }"><span class="stage-number" aria-hidden="true">{{ stage.articles.length && stage.articles.every(a => entry(a.url)?.status === 'done') ? '✓' : index + 1 }}</span><div><h2>{{ stage.title }}</h2><p>{{ stage.goal }}</p><div class="stage-meta"><span>前置：{{ stage.prerequisites }}</span><span>阅读约 {{ stage.articles.reduce((n, a) => n + a.minutes, 0) }} 分钟 · 实践时间因人而异</span></div><ul class="stage-articles"><li v-for="article in stage.articles" :key="article.url"><input :id="current.id + index + article.url" type="checkbox" :checked="entry(article.url)?.status === 'done'" :aria-label="`标记已掌握：${article.title}`" @change="toggleDone(article.url, article.title)" /><a :href="withBase(article.url)">{{ article.title }}</a><span>{{ article.minutes }} 分钟</span></li></ul><details><summary>实践任务与掌握标准</summary><p><strong>动手实践：</strong>{{ stage.task }}</p><p><strong>掌握标准：</strong>{{ stage.criteria }}</p></details></div></li></ol>
    <p class="learning-notice">进度保存在当前浏览器，可在「我的学习」导入或导出。勾选代表你已主动确认掌握，阅读到底不会自动完成。</p>
  </section>
</template>
