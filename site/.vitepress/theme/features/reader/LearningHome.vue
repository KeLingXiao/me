<script setup lang="ts">
import {siteConfig} from '../../../shared/site-config';
import {withBase} from 'vitepress';
import {ref, onMounted, onUnmounted} from 'vue';
import {topics} from '../../../shared/topics';
import {data} from '../../home.data.mts';
import HomeKnowledgeNetwork from '../home/HomeKnowledgeNetwork.vue';
import UpdateActivity from '../home/UpdateActivity.vue';
const articles = data.articles;
const latest = data.latest;
const featured = latest[0];
const networkReady = ref(false);
const starLayer = ref<HTMLElement>();
let starObserver: IntersectionObserver | undefined;
let idleTask: number | undefined;
let firstFrame = 0;
let secondFrame = 0;
let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  // Let the title and navigation paint before scheduling canvas initialization.
  firstFrame = requestAnimationFrame(() => {
    secondFrame = requestAnimationFrame(() => {
      if ('requestIdleCallback' in window) {
        idleTask = window.requestIdleCallback(
          () => {
            networkReady.value = true;
          },
          {timeout: 1000},
        );
      } else {
        fallbackTimer = setTimeout(() => {
          networkReady.value = true;
        }, 100);
      }
    });
  });
  starObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      (entry.target as HTMLElement).style.animationPlayState =
        entry.isIntersecting ? 'running' : 'paused';
    }
  });
  starLayer.value
    ?.querySelectorAll('span')
    .forEach((star) => starObserver!.observe(star));
});
onUnmounted(() => {
  cancelAnimationFrame(firstFrame);
  cancelAnimationFrame(secondFrame);
  if (idleTask !== undefined) window.cancelIdleCallback(idleTask);
  clearTimeout(fallbackTimer);
  starObserver?.disconnect();
});
// Deterministic positions keep the server and client render identical.
const backgroundStars = Array.from({length: 180}, (_, index) => ({
  left: `${((index * 73.137 + 11.3) % 100).toFixed(3)}%`,
  top: `${((index * 37.719 + 3.7) % 100).toFixed(3)}%`,
  width: index % 9 === 0 ? '3px' : index % 3 === 0 ? '2px' : '1.5px',
  height: index % 9 === 0 ? '3px' : index % 3 === 0 ? '2px' : '1.5px',
  '--star-opacity': String(0.45 + (index % 5) * 0.13),
  animationDelay: `${-(index % 11)}s`,
  animationDuration: `${3 + (index % 7) * 0.6}s`,
}));
const featuredSections =
  featured?.sections
    .map((section) => ({
      ...section,
      title: section.title
        .replace(/&(?:ZeroWidthSpace|#8203|#x200b);|\u200b/gi, '')
        .trim(),
    }))
    .filter(
      (section) =>
        section.id && section.title && section.title !== featured.title,
    )
    .slice(0, 3) || [];
const topicTitle = (id: string) => topics.find((t) => t.id === id)?.title || id;
function formatDate(value: string) {
  return value
    ? new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(value))
    : '学习笔记';
}
function search() {
  window.dispatchEvent(
    new KeyboardEvent('keydown', {key: 'k', ctrlKey: true, bubbles: true}),
  );
}
</script>
<template>
  <div class="universe-home">
    <div ref="starLayer" class="background-stars" aria-hidden="true">
      <span
        v-for="(star, index) in backgroundStars"
        :key="index"
        :style="star"
      />
    </div>
    <header class="header">
      <a class="brand" :href="withBase('/')">
        <svg viewBox="0 0 40 40">
          <g fill="none" stroke="currentColor" stroke-width="1.2">
            <ellipse
              cx="20"
              cy="20"
              rx="17"
              ry="7"
              transform="rotate(-38 20 20)"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="17"
              ry="7"
              transform="rotate(38 20 20)"
            />
          </g>
          <circle cx="20" cy="20" r="3" fill="currentColor" />
        </svg>

        <span>CS Lab</span>
      </a>

      <nav class="navigation">
        <a class="active" :href="withBase('/')">首页</a>
        <a :href="withBase('/graph.html')">知识图谱</a>
        <a :href="withBase('/notes/路线.html')">探索路线</a>
      </nav>

      <button
        class="icon-button"
        id="header-search"
        @click="search"
        aria-label="搜索"
      >
        <svg viewBox="0 0 24 24">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
      </button>
    </header>

    <!-- Hero -->

    <section class="hero">
      <div class="hero-title">
        <h1>向下探究原理，<span>向上构建世界</span></h1>
        <p class="hero-description hero-subtitle">你我共创世界</p>
      </div>
      <div class="space">
        <HomeKnowledgeNetwork v-if="networkReady" />
      </div>

      <div class="hero-content">
        <div class="hero-actions">
          <a class="button button-primary" :href="withBase('/notes/路线.html')">
            查看探索路线
            <span>→</span>
          </a>

          <a class="button button-secondary" :href="withBase('/graph.html')">
            探索知识图谱
            <span>↗</span>
          </a>
        </div>

        <div class="hero-statistics">
          <span
            ><strong>{{ articles.length }}</strong> 篇学习笔记</span
          >
          <i class="separator-dot"></i>
          <span
            ><strong>{{ topics.length }}</strong> 个知识方向</span
          >
        </div>
      </div>
    </section>

    <main class="container">
      <!-- Editorial -->

      <section class="section" id="recent">
        <div class="section-header">
          <div>
            <h2 class="section-title">最近更新</h2>
          </div>

          <span class="section-extra">按更新时间</span>
        </div>

        <div class="editorial-grid">
          <article
            v-if="featured"
            class="featured-note"
            aria-labelledby="featured-note-title"
          >
            <div class="note-meta">
              <span>{{ topicTitle(featured.topic) }}</span><span
                >{{ featured.minutes }} 分钟阅读</span
              >
            </div>
            <h3 id="featured-note-title">
              <a :href="withBase(featured.url)">{{ featured.title }}</a>
            </h3>
            <p class="note-summary">{{ featured.summary }}</p>
            <nav
              v-if="featuredSections.length"
              class="note-sections"
              aria-label="文章章节"
            >
              <p>这篇笔记里</p>
              <a
                v-for="section in featuredSections"
                :key="section.id"
                :href="withBase(featured.url) + '#' + section.id"
                ><span>{{ section.title }}</span
                ><span aria-hidden="true">↗</span></a
              >
            </nav>
            <div class="note-bottom">
              <time v-if="featured.updated" :datetime="featured.updated"
                >更新于 {{ formatDate(featured.updated) }}</time
              ><a :href="withBase(featured.url)"
                >阅读这篇笔记 <span aria-hidden="true">→</span></a
              >
            </div>
          </article>

          <div class="recent-articles">
            <a
              v-for="article in latest.slice(1)"
              :key="article.url"
              class="article-row"
              :href="withBase(article.url)"
              ><div>
                <div class="article-date">
                  {{ formatDate(article.updated) }}
                </div>
                <h3>{{ article.title }}</h3>
                <p>{{ article.summary }}</p>
                <div class="article-metadata">
                  <span>{{ topicTitle(article.topic) }}</span><i></i
                  ><span>{{ article.minutes }} 分钟阅读</span>
                </div>
              </div>
              <span class="article-arrow">↗</span></a
            >
          </div>
        </div>
      </section>

      <UpdateActivity class="home-activity" />
      <!-- Footer -->

      <footer class="footer">
        <div class="footer-bottom">
          <span>© 2026 CS Lab</span>

          <a
            :href="siteConfig.repository"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </footer>
    </main>
  </div>
</template>
<style scoped src="../home/universe-home.css"></style>
<style scoped>
.universe-home {
  --background: #07080c;
  --surface: #101219;
  --surface-hover: #151a25;
  --text-primary: #e9ecf3;
  --text-secondary: #939aaa;
  --text-muted: #747e94;
  --primary: #b9c8fa;
  --primary-hover: #dce5ff;
  --border: rgba(225, 232, 255, 0.08);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  line-height: 1.65;
  font-size: 14px;
}
.universe-home .article-row {
  margin: 0;
  background: none;
  border-radius: 0;
}
.universe-home .article-row p {
  -webkit-line-clamp: 2;
}
.home-activity {
  margin: 0 0 66px;
  max-width: none;
}
.universe-home :deep(.space canvas) {
  mask-image: linear-gradient(
    to bottom,
    transparent,
    #000 10%,
    #000 78%,
    transparent
  );
}

.hero-title {
  position: relative;
  z-index: 2;
  padding: 32px 6% 12px;
  animation: title-arrive 1.1s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.hero-title h1 {
  margin: 18px 0 16px;
  animation: title-float 7s ease-in-out 1.1s infinite;
}
.hero-subtitle {
  max-width: 680px;
  margin: 0 auto;
  font-size: 15px;
  line-height: 1.95;
  text-wrap: balance;
}
.hero-title h1 span {
  display: inline-block;
  text-shadow: 0 0 35px #b9c8fa20;
}
.hero .space {
  height: clamp(380px, 39vw, 590px);
  margin-top: -32px;
}
.hero .hero-content {
  margin-top: -16px;
}
@keyframes title-arrive {
  from {
    opacity: 0;
    transform: translateY(28px);
    filter: blur(7px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
    filter: blur(0);
  }
}
@keyframes title-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-7px);
  }
}
@media (max-width: 640px) {
  .hero-title {
    padding-top: 24px;
  }
  .hero-subtitle {
    font-size: 12px;
  }
  .hero .space {
    height: 350px;
    margin-top: -12px;
  }
  .hero .hero-content {
    margin-top: -4px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hero-title,
  .hero-title h1 {
    margin: 18px 0 16px;
    animation: none;
  }
}

.featured-note {
  min-width: 0;
  padding: 27px 0 0;
  border-top: 1px solid var(--border);
}
.note-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--text-muted);
  font-size: 12px;
}
.note-meta span + span {
  padding-left: 16px;
  border-left: 1px solid var(--border);
}
.featured-note h3 {
  margin: 20px 0 16px;
  font-size: clamp(28px, 3vw, 40px);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.35;
}
.featured-note h3 a {
  text-decoration: none;
}
.featured-note h3 a:hover {
  color: var(--primary);
}
.note-summary {
  max-width: 36em;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.95;
  text-wrap: pretty;
}
.note-sections {
  margin-top: 30px;
  padding-left: 16px;
  border-left: 1px solid #b9c8fa30;
}
.note-sections p {
  margin: 0 0 10px;
  color: var(--text-muted);
  font-size: 11px;
}
.note-sections a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  max-width: 400px;
  padding: 7px 0;
  color: #bdc3d0;
  font-size: 13px;
  line-height: 1.6;
}
.note-sections a span:last-child {
  flex-shrink: 0;
  color: var(--text-muted);
}
.note-sections a:hover {
  color: var(--primary);
}
.note-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 32px;
  padding: 18px 0;
  border-top: 1px solid var(--border);
  font-size: 12px;
}
.note-bottom time {
  color: var(--text-muted);
}
.note-bottom a {
  display: inline-flex;
  gap: 14px;
  color: var(--primary);
}
.note-bottom a:hover {
  text-decoration: underline;
  text-underline-offset: 5px;
}
@media (max-width: 640px) {
  .featured-note {
    padding-top: 22px;
  }
  .note-summary {
    font-size: 14px;
  }
  .note-sections {
    margin-top: 24px;
  }
  .note-bottom {
    margin-top: 24px;
  }
}
</style>
