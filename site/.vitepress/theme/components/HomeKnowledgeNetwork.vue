<script setup lang="ts">
import {ref, onMounted, onUnmounted} from 'vue';
import {withBase} from 'vitepress';
import {data} from '../home.data.mts';
import {CelestialOrbit} from '../celestial-orbit-controller.js';
const articles = [...data.articles].sort((a, b) => a.url.localeCompare(b.url));
const canvas = ref<HTMLCanvasElement>();
const staticCanvas = ref<HTMLCanvasElement>();
const root = ref<HTMLElement>();
let scrollFrame = 0;
const paused = ref(false);
const links = new Map<string, HTMLAnchorElement>();
const transforms = new WeakMap<HTMLAnchorElement, {x: number; y: number}>();
let scene: CelestialOrbit | undefined;
let media: MediaQueryList;
let heroTop = 0;
let scrollRange = 400;
let lastZoom = '';
let layoutObserver: ResizeObserver | undefined;
// Keep established captions first, so small orbital movements do not reshuffle
// the whole label set. Collision tests use estimated text boxes, never DOM reads.
let visibleLabels = new Set<string>();
let nextLabels = new Set<string>();
const labelWidths = new Map<string, number>();
const labelRects = Array.from({length: 25}, () => ({
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
}));
let labelLayoutWidth = NaN;
let labelLayoutHeight = NaN;
const labelArticles = new Set<string>();
function chooseLabels(bodies: any[], width: number, height: number) {
  // Lock membership for this layout: orbital motion must never swap captions.
  // Wait for real renderer positions before selecting the initial set.
  if (
    width === labelLayoutWidth &&
    height === labelLayoutHeight &&
    bodies.length === labelArticles.size &&
    bodies.every((body) => labelArticles.has(body.particle.article.url))
  )
    return;
  if (
    !bodies.every(
      (body) =>
        Number.isFinite(body.position.x) && Number.isFinite(body.position.y),
    )
  )
    return;

  nextLabels.clear();
  const mobile = width < 768;
  const limit = mobile ? 10 : 24;
  let count = 0;
  for (let pass = 0; pass < 3; pass++) {
    for (const body of bodies) {
      const {article, caption} = body.particle;
      const {x, y} = body.position;
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const focused = links.get(article.url) === document.activeElement;
      if (
        pass === 0
          ? !focused
          : pass === 1
            ? focused || !visibleLabels.has(article.url)
            : focused || visibleLabels.has(article.url)
      )
        continue;
      if (count >= limit && !focused) continue;
      let units = labelWidths.get(article.url);
      if (units === undefined) {
        units = Array.from(article.title || '').reduce(
          (sum, char) => sum + (char.charCodeAt(0) > 255 ? 1 : 0.6),
          0,
        );
        labelWidths.set(article.url, units);
      }
      const textWidth = Math.min(
        mobile ? Math.min(112, Math.max(76, width * 0.25)) : 180,
        units * (mobile ? 10 : 11) + 10,
      );
      const left =
        caption === 'left'
          ? x - 14 - textWidth
          : caption === 'below'
            ? x - textWidth / 2
            : x + 14;
      const top = caption === 'below' ? y + 14 : y - 10;
      const right = left + textWidth;
      const bottom = top + 24;
      if (
        !focused &&
        (left < 8 || right > width - 8 || top < 12 || bottom > height - 24)
      )
        continue;
      const retained = visibleLabels.has(article.url);
      const gapX = retained ? 2 : 24;
      const gapY = retained ? 2 : 18;
      let overlaps = false;
      for (let i = 0; i < count; i++) {
        const rect = labelRects[i];
        if (
          left < rect.right + gapX &&
          right + gapX > rect.left &&
          top < rect.bottom + gapY &&
          bottom + gapY > rect.top
        ) {
          overlaps = true;
          break;
        }
      }
      if (overlaps && !focused) continue;
      const rect = labelRects[count++];
      rect.left = left;
      rect.top = top;
      rect.right = right;
      rect.bottom = bottom;
      nextLabels.add(article.url);
    }
  }
  if (nextLabels.size) {
    labelLayoutWidth = width;
    labelLayoutHeight = height;
    labelArticles.clear();
    for (const body of bodies) labelArticles.add(body.particle.article.url);
  }
  const previous = visibleLabels;
  visibleLabels = nextLabels;
  nextLabels = previous;
}
function measureScrollRange() {
  const hero = root.value?.closest('.hero');
  if (!hero) return;
  heroTop = hero.getBoundingClientRect().top + window.scrollY;
  scrollRange = Math.max(400, window.innerHeight * 0.8);
  scrollChanged();
}
function register(url: string, el: unknown) {
  if (el) links.set(url, el as HTMLAnchorElement);
  else links.delete(url);
}
function motion() {
  paused.value = scene?.togglePause() ?? true;
}
function syncMotion() {
  if (scene) {
    scene.paused = media.matches;
    paused.value = scene.paused;
    scene.start();
  }
}
function hold() {
  if (scene) scene.held = true;
}
function release() {
  if (scene) {
    scene.held = false;
    scene.start();
  }
}
function updateScrollZoom() {
  scrollFrame = 0;
  if (!root.value || !scene) return;
  const progress = Math.max(
    0,
    Math.min(1, (window.scrollY - heroTop) / scrollRange),
  );
  const zoom = (1 + progress * 0.65).toFixed(3);
  if (zoom === lastZoom) return;
  lastZoom = zoom;
  scene.setScrollZoom(Number(zoom), media?.matches ?? false);
  root.value.dataset.scrollZoom = zoom;
}
function scrollChanged() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollZoom);
}
onMounted(() => {
  scene = new CelestialOrbit(
    canvas.value,
    articles,
    (bodies: any[], width = Infinity, height = Infinity) => {
      chooseLabels(bodies, width, height);
      for (const body of bodies) {
        const el = links.get(body.particle.article.url);
        if (!el) continue;
        // Never-shown captions need no DOM work. Previously shown captions keep
        // tracking their star so their fade-out remains attached to it.
        if (
          !visibleLabels.has(body.particle.article.url) &&
          !transforms.has(el)
        )
          continue;
        const {x, y} = body.position;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

        const outside =
          x < -210 || x > width + 210 || y < -50 || y > height + 50;
        // Keep keyboard focus reachable; restore position before showing again.
        if (outside && document.activeElement !== el) {
          if (el.hasAttribute('data-positioned')) delete el.dataset.positioned;
          continue;
        }
        if (el.dataset.caption !== body.particle.caption)
          el.dataset.caption = body.particle.caption;
        const previous = transforms.get(el);
        if (
          !previous ||
          Math.abs(previous.x - x) >= 0.1 ||
          Math.abs(previous.y - y) >= 0.1
        ) {
          el.style.transform = `translate3d(${(x - 10).toFixed(1)}px,${(y - 10).toFixed(1)}px,0)`;
          if (previous) {
            previous.x = x;
            previous.y = y;
          } else transforms.set(el, {x, y});
        }
        // SSR links stay hidden until their first valid star position is applied.
        if (visibleLabels.has(body.particle.article.url)) {
          if (!el.hasAttribute('data-positioned')) el.dataset.positioned = '';
        } else if (el.hasAttribute('data-positioned')) {
          delete el.dataset.positioned;
        }
        // The caption is rigidly attached to its star. Only this shared transform moves.
        // Hidden captions keep tracking their star throughout the opacity transition.
      }
    },
    staticCanvas.value,
  );
  paused.value = scene.paused;
  media = matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', syncMotion);
  measureScrollRange();
  layoutObserver = new ResizeObserver(measureScrollRange);
  if (root.value) layoutObserver.observe(root.value.closest('.hero')!);
  window.addEventListener('scroll', scrollChanged, {passive: true});
  window.addEventListener('resize', measureScrollRange);
});
onUnmounted(() => {
  cancelAnimationFrame(scrollFrame);
  window.removeEventListener('scroll', scrollChanged);
  window.removeEventListener('resize', measureScrollRange);
  layoutObserver?.disconnect();
  scene?.destroy();
  media?.removeEventListener('change', syncMotion);
});
</script>
<template>
  <div ref="root" class="celestial-network">
    <div class="static-layer" aria-hidden="true">
      <canvas ref="staticCanvas" />
    </div>
    <canvas ref="canvas" aria-label="可拖动旋转的文章轨道星系" />
    <nav class="star-links" aria-label="探索星系中的文章">
      <a
        v-for="article in articles"
        :key="article.url"
        :ref="(el) => register(article.url, el)"
        :href="withBase(article.url)"
        :aria-label="article.title"
        :title="article.title"
        @pointerenter="hold"
        @pointerleave="release"
        @focus="hold"
        @blur="release"
        ><span>{{ article.title }}</span></a
      >
    </nav>
    <button
      class="motion-control"
      :aria-label="paused ? '播放动画' : '暂停动画'"
      :aria-pressed="paused"
      @click="motion"
    >
      {{ paused ? '▶' : 'Ⅱ' }}
    </button>
  </div>
</template>
<style scoped>
.celestial-network {
  position: absolute;
  inset: 0;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}
.static-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.static-layer canvas {
  transform-origin: 0 0;
}
canvas[aria-label] {
  position: relative;
}
canvas:active {
  cursor: grabbing;
}
.star-links {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.star-links a {
  visibility: hidden;
  opacity: 0;
  transition:
    opacity 240ms ease,
    visibility 0s linear 240ms;
  position: absolute;
  left: 0;
  top: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  pointer-events: none;
}
.star-links a[data-positioned] {
  visibility: visible;
  opacity: 1;
  transition-delay: 0s;
  pointer-events: auto;
}
.star-links span {
  opacity: 0.82;
  position: absolute;
  top: 0;
  left: 24px;
  width: max-content;
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 2px 5px;
  color: #aebad7;
  font-size: 11px;
  line-height: 20px;
  pointer-events: auto;
  text-shadow: 0 1px 2px #07080c;
  color-scheme: dark;
}
.star-links [data-caption='left'] span {
  left: auto;
  right: 24px;
}
.star-links [data-caption='below'] span {
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
}
.star-links a:hover,
.star-links a:focus-visible {
  outline: 1px solid var(--vp-c-brand-1);
  z-index: 2;
}
.star-links a:hover span,
.star-links a:focus-visible span {
  opacity: 1;
  max-width: 280px;
  border: 1px solid var(--vp-c-border);
  border-radius: 5px;
  background: #101219e8;
  color: #e9ecf3;
  pointer-events: auto;
}
@media (max-width: 767px), (pointer: coarse) {
  .star-links span {
    max-width: clamp(76px, 25vw, 112px);
    font-size: clamp(9px, 2.4vw, 10px);
    text-shadow: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .star-links a,
  .star-links span {
    transition: none;
  }
}
.motion-control {
  position: absolute;
  right: 7%;
  bottom: 40px;
  width: 32px;
  height: 32px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 50%;
  color: var(--vp-c-text-3);
  background: transparent;
  cursor: pointer;
}
.motion-control:hover {
  color: var(--vp-c-brand-1);
  border-color: currentColor;
}
</style>
