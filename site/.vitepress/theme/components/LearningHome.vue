<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { topics, topicUrl } from '../../topics'
import { data } from '../page-previews.data.mts'
import { useLearning, loadLearning } from '../learning'
import ArticleList from './ArticleList.vue'
const articles = data.filter(a => a.topic)
const { recent, completed } = useLearning()
const resume = computed(() => recent.value.find(a => a.status === 'learning' && articles.some(item => item.url && decodeURIComponent(item.url).replace(/\.html$/, '') === a.path)))
const latest = [...articles].filter(a => a.updated).sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 4)
function search() { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })) }
onMounted(loadLearning)
</script>
<template>
  <main class="learning-page learning-home">
    <section class="learning-hero">
      <div class="eyebrow">CS 通关 · 开发者的学习空间</div>
      <h1>构建你的<br class="hero-break" />计算机知识体系<span>。</span></h1>
      <p>从技术原理到工程实践，让零散的知识连接起来。<br />按路线深入学习，也随时回来查找答案。</p>
      <button class="home-search" @click="search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><span>搜索知识、技术原理、面试问题…</span><kbd>Ctrl K</kbd></button>
      <div class="page-actions"><a class="primary-action" :href="withBase('/notes/路线')">开始系统学习</a><a class="secondary-action" :href="withBase('/graph')">探索知识图谱</a></div>
      <div class="hero-facts"><span>{{ articles.length }} 篇学习笔记</span><span>{{ topics.length }} 个知识方向</span><span>持续学习，持续更新</span></div>
    </section>
    <section v-if="resume" class="continue-card" aria-labelledby="continue-title">
      <div><div class="eyebrow">接着上次的思路</div><h2 id="continue-title">{{ resume.title }}</h2><p>{{ resume.heading ? `上次读到「${resume.heading}」` : '阅读位置已为你保存' }}</p><div class="learning-progress"><span :style="{ width: `${resume.progress}%` }" /></div><small>已读 {{ resume.progress }}% · 已掌握 {{ completed.length }} 篇</small></div>
      <a class="secondary-action" :href="withBase(resume.path + '.html')">继续阅读</a>
    </section>
    <section class="home-section" aria-labelledby="topics-title">
      <div class="section-heading"><div><span class="eyebrow">从这里出发</span><h2 id="topics-title">探索知识体系</h2></div><a :href="withBase('/notes/路线')">不知道从哪开始？查看学习路线</a></div>
      <div class="topic-grid"><a v-for="topic in topics" :key="topic.id" :href="withBase(topicUrl(topic.id))" class="topic-card"><span class="topic-symbol" aria-hidden="true">{{ topic.symbol }}</span><h3>{{ topic.title }}</h3><p>{{ topic.detail }}</p><small>{{ articles.filter(a => a.topic === topic.id).length }} 篇笔记</small></a><a class="topic-card review-card" :href="withBase('/review')"><span class="topic-symbol" aria-hidden="true">?</span><h3>面试复习</h3><p>主动回忆 · 高频问题 · 查漏补缺</p><small>先独立思考，再查看答案</small></a></div>
    </section>
    <section class="home-section" aria-labelledby="updates-title"><div class="section-heading"><div><span class="eyebrow">知识在生长</span><h2 id="updates-title">最近更新</h2></div><span class="muted">按文章提交日期排列</span></div><ArticleList :articles="latest" /></section>
    <footer class="learning-footnote"><span>把知识学懂，再把它用起来。</span><a href="https://github.com/Like-Su/me">在 GitHub 上查看笔记</a></footer>
  </main>
</template>
