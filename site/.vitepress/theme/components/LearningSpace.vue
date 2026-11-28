<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../page-previews.data.mts'
import { loadLearning, useLearning, articlePath } from '../learning'
import ArticleList from './ArticleList.vue'
const { state, recent, completed, storageAvailable, entry, bookmarked, importData } = useLearning()
const tab = ref('learning'), message = ref(''), query = ref('')
const articles = data.filter(a => a.topic)
const known = new Set(articles.map(a => articlePath(a.url)))
const knownEntries = computed(() => recent.value.filter(a => known.has(a.path)))
const mastered = computed(() => completed.value.filter(a => known.has(a.path)).length)
const visible = computed(() => (tab.value === 'saved' ? articles.filter(a => bookmarked(a.url)) : knownEntries.value.filter(e => tab.value === 'history' || e.status === tab.value).map(e => articles.find(a => articlePath(a.url) === e.path)!)).filter(a => a.title.toLowerCase().includes(query.value.toLowerCase())))
function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state.value, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = url; a.download = 'cs-learning.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  message.value = '学习记录已导出。'
}
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try { if (file.size > 2 * 1024 * 1024) throw new Error('文件超过 2 MB，请检查是否为本站学习数据。'); const value = JSON.parse(await file.text()); importData(value); message.value = '学习记录已导入。' }
  catch (error) { message.value = error instanceof Error ? error.message : '导入失败，请检查文件格式。' }
  input.value = ''
}
onMounted(loadLearning)
</script>
<template>
  <main class="learning-page"><div class="eyebrow">每一次学习都有迹可循</div><h1>我的学习</h1><p class="page-intro">整理收藏、回到上次的阅读位置，看到自己一步步积累的知识。</p>
    <div class="learning-stats"><div><strong>{{ mastered }}</strong><span>已掌握</span></div><div><strong>{{ knownEntries.filter(e => e.status === 'learning').length }}</strong><span>学习中</span></div><div><strong>{{ articles.filter(a => bookmarked(a.url)).length }}</strong><span>已收藏</span></div><div><strong>{{ Math.round(mastered / Math.max(1, articles.length) * 100) }}<small>%</small></strong><span>全站掌握率</span></div></div>
    <div class="section-heading"><h2>你的学习记录</h2><a :href="withBase('/notes/路线')">查看学习路线</a></div><div class="collection-tools"><div class="segmented-control" role="group" aria-label="学习记录类型"><button v-for="item in [{ id: 'learning', title: '学习中' }, { id: 'done', title: '已掌握' }, { id: 'saved', title: '收藏' }, { id: 'history', title: '最近阅读' }]" :key="item.id" :aria-pressed="tab === item.id" @click="tab = item.id">{{ item.title }}</button></div><input v-model="query" type="search" placeholder="查找学习记录…" aria-label="查找学习记录" /></div>
    <ArticleList :articles="visible" /><div v-if="!visible.length" class="empty-state"><h2>{{ query ? '没有匹配的学习记录' : '从一篇笔记开始积累' }}</h2><p>{{ query ? '试试其他关键词或切换记录类型。' : '阅读文章后会出现在这里，收藏和掌握状态也会一起保存。' }}</p><a class="secondary-action" :href="withBase('/notes/路线')">选择学习方向</a></div>
    <section class="data-management"><div><h2>学习数据</h2><p>记录仅保存在当前浏览器。换设备前可以先导出备份；导入会替换当前学习记录与收藏。</p></div><div class="page-actions"><button class="secondary-action" @click="exportData">导出 JSON</button><label class="secondary-action import-label">导入 JSON<input type="file" accept="application/json,.json" aria-label="导入学习数据，替换当前记录" @change="importFile" /></label></div><p v-if="message" role="status">{{ message }}</p><p v-if="!storageAvailable" role="status">浏览器存储暂不可用，本次记录可能无法保留。可先导出备份。</p></section>
  </main>
</template>
