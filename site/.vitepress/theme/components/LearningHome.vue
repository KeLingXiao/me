<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { topics } from '../../topics'
import { data } from '../page-previews.data.mts'
import { useLearning, loadLearning } from '../learning'
import ArticleList from './ArticleList.vue'
import HomeKnowledgeNetwork from './HomeKnowledgeNetwork.vue'
const articles = data.filter(a => a.topic)
const { recent, completed } = useLearning()
const resume = computed(() => recent.value.find(a => a.status === 'learning' && articles.some(item => item.url && decodeURIComponent(item.url).replace(/\.html$/, '') === a.path)))
const latest = [...articles].filter(a => a.updated).sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated)).slice(0, 4)
function search() { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })) }
onMounted(loadLearning)
</script>
<template>
  <main class="learning-page learning-home">
    <section class="learning-hero" aria-labelledby="home-title">
      <HomeKnowledgeNetwork />
      <div class="home-introduction">
        <h1 id="home-title">学有所思，知有所连。</h1>
        <p class="home-description">从技术原理到工程实践，<br />构建你的计算机知识体系。</p>
        <p class="home-supporting">按路线深入学习，也随时回来查找答案。</p>
        <div class="page-actions"><a class="primary-action" :href="withBase('/notes/路线')">开始系统学习<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a><a class="home-graph-link" :href="withBase('/graph')">探索知识图谱</a></div>
      </div>
    </section>
      <div class="home-utility">
        <div class="hero-facts"><span>{{ articles.length }} 篇学习笔记</span><span>{{ topics.length }} 个知识方向</span></div>
        <button class="home-search" @click="search" aria-label="搜索知识、技术原理、面试问题"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><span>搜索知识、原理、面试问题</span><kbd>Ctrl K</kbd></button>
      </div>
    <section v-if="resume" class="continue-card" aria-labelledby="continue-title">
      <div><div class="eyebrow">接着上次的思路</div><h2 id="continue-title">{{ resume.title }}</h2><p>{{ resume.heading ? `上次读到「${resume.heading}」` : '阅读位置已为你保存' }}</p><div class="learning-progress"><span :style="{ width: `${resume.progress}%` }" /></div><small>已读 {{ resume.progress }}% · 已掌握 {{ completed.length }} 篇</small></div>
      <a class="secondary-action" :href="withBase(resume.path + '.html')">继续阅读</a>
    </section>
    <section class="home-section" aria-labelledby="updates-title"><div class="section-heading"><h2 id="updates-title">最近更新</h2><span class="muted">按更新时间 · 日本时间</span></div><ArticleList v-if="latest.length" :articles="latest" /><p v-else class="home-empty">暂无更新记录。你可以先<a :href="withBase('/notes/路线')">从学习路线开始</a>。</p></section>
    <footer class="learning-footnote"><span>把知识学懂，再把它用起来。</span><a href="https://github.com/Like-Su/me">在 GitHub 上查看笔记</a></footer>
  </main>
</template>
<style scoped>
.learning-home { --home-space: 24px; --home-motion-fast: 150ms; --home-radius: 6px; }
.learning-home .learning-hero { display: grid; grid-template-columns: 1fr 1fr; align-items: center; column-gap: 32px; max-width: none; padding: 32px 0 0; }
.home-introduction { padding: 24px 0 40px; }
.learning-home .learning-hero h1 { font-size: clamp(36px, 4.2vw, 56px); line-height: 1.3; letter-spacing: -.025em; font-weight: 650; margin: 0 0 28px; }
.home-description { font-size: 19px; line-height: 1.8; color: var(--vp-c-text-2); }
.home-supporting { margin-top: 12px; font-size: 15px; line-height: 1.8; color: var(--vp-c-text-2); }
.learning-home .page-actions { align-items: center; gap: 24px; margin-top: 28px; }
.learning-home .primary-action { min-height: 46px; gap: 12px; border-radius: var(--home-radius); transition: background-color var(--home-motion-fast) ease; }
.home-graph-link { display: inline-flex; align-items: center; min-height: 44px; color: var(--vp-c-brand-1); font-size: 14px; text-underline-offset: 5px; }
.home-graph-link { border:1px solid var(--vp-c-border); border-radius:6px; padding:0 18px; color:var(--vp-c-text-1); }
.home-graph-link:hover { text-decoration: underline; }
.home-utility { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 20px 0; margin-top: 28px; border-block: 1px solid var(--vp-c-divider); }
.learning-home .hero-facts { margin: 0; gap: 24px; font-size: 13px; color: var(--vp-c-text-2); }
.learning-home .home-search { width: auto; min-height: 44px; padding: 8px 12px; border: 0; background: transparent; border-radius: var(--home-radius); font-size: 14px; transition: background-color var(--home-motion-fast) ease; }
.learning-home .home-search:hover { background: var(--vp-c-bg-alt); color: var(--vp-c-brand-1); }
.learning-home .home-search svg { flex-shrink: 0; }
.learning-home .home-search kbd { margin-left: 24px; }
.learning-home .home-section { padding-top: 40px; }
.learning-home .section-heading { margin-bottom: 20px; }
.learning-home .section-heading h2 { margin: 0; font-size: 22px; }
.learning-home .section-heading .muted { font-size: 13px; }
.home-empty { padding: 28px 0; font-size: 15px; color: var(--vp-c-text-2); }
.home-empty a { color: var(--vp-c-brand-1); text-decoration: underline; text-underline-offset: 4px; }
@media (max-width: 959px) { .learning-home .learning-hero { column-gap: 8px; } .home-supporting { max-width: 20em; } }
@media (max-width: 959px) {
  .learning-home .learning-hero { grid-template-columns: 1fr; padding-top: 12px; }
  .home-introduction { padding: 0; }
  .learning-home .learning-hero h1 { margin-bottom: 20px; font-size: 40px; }
  .home-description { font-size: 17px; }
  .home-supporting { max-width: none; font-size: 14px; }
  .home-utility { grid-row: 2; flex-direction: column; align-items: stretch; gap: 12px; margin-top: 28px; padding: 16px 0; }
  .learning-home .home-search { padding: 10px 0; }
  .learning-home .home-section { padding-top: 32px; }
}
@media (max-width: 374px) { .learning-home .page-actions { gap: 12px; } .learning-home .primary-action { padding-inline: 12px; } }
/* A quiet centered opening, with motion grounded below the reading area. */
.learning-home .learning-hero { position:relative; isolation:isolate; display:flex; justify-content:center; align-items:flex-start; min-height:820px; padding:56px 0 500px; overflow:visible; }
.home-introduction { position:relative; z-index:1; width:min(100%,680px); padding:12px 20px; text-align:center; }
.learning-home .learning-hero h1 { font-size:clamp(32px,3.6vw,48px); font-weight:600; line-height:1.4; margin:0 0 22px; letter-spacing:-.035em; text-wrap:balance; }
.home-description { font-size:17px; line-height:1.8; }
.home-description br { display:none; }
.home-supporting { max-width:none; font-size:14px; margin-top:8px; }
.learning-home .page-actions { justify-content:center; margin-top:26px; }
.home-utility { margin-top:0; border-top:0; }
@media(max-width:959px) { .learning-home .learning-hero { min-height:760px; padding-top:48px; } }
@media(max-width:639px) { .learning-home .learning-hero { min-height:680px; padding:32px 0 380px; } .home-introduction { padding:12px 4px; } .learning-home .learning-hero h1 { font-size:32px; max-width:10em; margin-inline:auto; } .home-description { font-size:15px; } .home-description br { display:block; } .home-supporting { font-size:13px; } }
@media (prefers-reduced-motion: reduce) { .learning-home .primary-action, .learning-home .home-search { transition: none; } }
</style>
