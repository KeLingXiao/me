<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { diagramPalette, renderMermaid, type DiagramStyle } from './mermaid'
import { createDiagramPlayer, emptyPlayback } from './diagram-player'

const props = defineProps<{ source: string }>()
const { isDark } = useData()
const root = ref<HTMLElement>(), viewport = ref<HTMLElement>(), graph = ref<HTMLElement>()
const svg = ref(''), error = ref(''), loading = ref(false), look = ref<DiagramStyle>('modern')
const direction = ref<'LR' | 'TB'>()
const sourceDirection = computed(() => props.source.match(/^(\s*(?:flowchart|graph))\s+(LR|RL|TB|TD|BT)\b/m)?.[2])
const horizontal = computed(() => ['LR', 'RL'].includes(direction.value || sourceDirection.value || ''))
const renderSource = computed(() => direction.value ? props.source.replace(/^(\s*(?:flowchart|graph))\s+(LR|RL|TB|TD|BT)\b/m, (_, head) => `${head} ${direction.value}`) : props.source)
const playback = ref(emptyPlayback())
const styles: { value: DiagramStyle; label: string }[] = [{ value: 'modern', label: '现代' }, { value: 'classic', label: '经典' }, { value: 'sketch', label: '手绘' }]
const x = ref(0), y = ref(0), scale = ref(1), fitScale = ref(1)
const dragging = ref(false), fullScreen = ref(false)
let player: ReturnType<typeof createDiagramPlayer> | undefined
let activated = false, mounted = false, request = 0, originalSvg = '', autoFit = true
let observer: IntersectionObserver | undefined, resize: ResizeObserver | undefined
let pointer: { id: number; x: number; y: number; ox: number; oy: number } | undefined
let moved = false
const percent = computed(() => Math.round(scale.value / fitScale.value * 100))
function fit() {
  const box = graph.value?.querySelector('svg')?.viewBox.baseVal, area = viewport.value
  if (!box?.width || !box.height || !area) return
  fitScale.value = Math.max(.03, Math.min((area.clientWidth - 48) / box.width, (area.clientHeight - 96) / box.height, 1.4))
  scale.value = fitScale.value; x.value = y.value = 0; autoFit = true
}
function zoom(value: number, anchorX = 0, anchorY = 0) {
  const next = Math.max(fitScale.value * .35, Math.min(fitScale.value * 5, value))
  x.value = anchorX - (anchorX - x.value) * next / scale.value
  y.value = anchorY - (anchorY - y.value) * next / scale.value
  scale.value = next; autoFit = false
}
function wheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey && !fullScreen.value) return
  event.preventDefault()
  const box = viewport.value!.getBoundingClientRect()
  zoom(scale.value * Math.exp(-event.deltaY * .001), event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2)
}
function down(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button, .md-node')) return
  moved = false; dragging.value = true
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: x.value, oy: y.value }
  viewport.value!.setPointerCapture(event.pointerId); event.preventDefault()
}
function move(event: PointerEvent) {
  if (pointer?.id !== event.pointerId) return
  moved ||= Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 4
  x.value = pointer.ox + event.clientX - pointer.x; y.value = pointer.oy + event.clientY - pointer.y; autoFit = false
}
function up(event?: PointerEvent) {
  if (!pointer || event && event.pointerId !== pointer.id) return
  const id = pointer.id; pointer = undefined; dragging.value = false
  if (viewport.value?.hasPointerCapture(id)) viewport.value.releasePointerCapture(id)
}
function canvasClick(event: MouseEvent) {
  if (!moved && event.target instanceof Element && !event.target.closest('button, .md-node')) player?.leave()
  moved = false
}
function keyboard(event: KeyboardEvent) {
  if (event.key === 'Escape') player?.leave()
  if (event.target !== viewport.value) return
  if (event.key === '0') fit()
  else if (event.key === '+' || event.key === '=') zoom(scale.value * 1.2)
  else if (event.key === '-') zoom(scale.value / 1.2)
  else return
  event.preventDefault()
}
async function fullscreen() {
  try { if (fullScreen.value) await document.exitFullscreen(); else await viewport.value?.requestFullscreen() }
  catch { error.value = '当前浏览器无法进入全屏，可使用缩放按钮查看图表。' }
}
function syncFullscreen() { fullScreen.value = document.fullscreenElement === viewport.value }
function download() {
  if (!originalSvg) return
  const url = URL.createObjectURL(new Blob([originalSvg], { type: 'image/svg+xml;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = `diagram-${look.value}.svg`; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function draw() {
  if (!mounted || !activated || !root.value) return
  const current = ++request
  player?.dispose(); player = undefined; up()
  loading.value = true; error.value = ''; playback.value = emptyPlayback()
  try {
    const result = await renderMermaid(renderSource.value, isDark.value, look.value, diagramPalette(root.value))
    if (!mounted || current !== request) return
    svg.value = originalSvg = result.svg
    await nextTick()
    if (!mounted || current !== request) return
    const element = graph.value!.querySelector('svg')!
    x.value = y.value = 0; scale.value = 1
    element.style.maxWidth = 'none'; element.style.width = `${element.viewBox.baseVal.width}px`; element.style.height = `${element.viewBox.baseVal.height}px`
    await nextTick()
    if (!mounted || current !== request) return
    player = createDiagramPlayer(element, viewport.value!, value => { playback.value = value })
    element.style.width = `${element.viewBox.baseVal.width}px`; element.style.height = `${element.viewBox.baseVal.height}px`; fit()
  } catch {
    if (!mounted || current !== request) return
    player?.dispose(); player = undefined; svg.value = originalSvg = ''
    error.value = '图表无法渲染，请检查 Mermaid 语法。'
  } finally { if (mounted && current === request) loading.value = false }
}
watch(() => props.source, () => { direction.value = undefined })
watch([renderSource, isDark, look], draw)
onMounted(() => {
  mounted = true
  observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !activated) { activated = true; observer?.disconnect(); draw() }
  }, { rootMargin: '200px' })
  observer.observe(root.value!)
  resize = new ResizeObserver(() => { if (autoFit) fit() }); resize.observe(viewport.value!)
  document.addEventListener('fullscreenchange', syncFullscreen)
})
onBeforeUnmount(() => {
  mounted = false; request++; player?.dispose(); observer?.disconnect(); resize?.disconnect(); up()
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<template>
  <figure ref="root" class="mermaid-diagram vp-raw" :data-look="look" :aria-busy="loading">
    <div class="md-toolbar">
      <div class="md-styles" role="group" aria-label="图表风格"><button v-for="style in styles" :key="style.value" type="button" :aria-pressed="look === style.value" @click="look = style.value">{{ style.label }}</button></div>
      <div class="md-tools"><button v-if="sourceDirection" type="button" :disabled="!svg || loading" @click="direction = horizontal ? 'TB' : 'LR'">{{ horizontal ? '纵向布局' : '横向布局' }}</button><button type="button" :disabled="!svg || loading" @click="fit">适应画布</button><button type="button" :disabled="!svg || loading" @click="download">下载 SVG</button><button type="button" :disabled="!svg || loading" @click="fullscreen">全屏</button></div>
    </div>
    <div ref="viewport" class="md-viewport" :class="{ 'is-dragging': dragging }" tabindex="0" aria-label="图表画布，拖动平移，Ctrl 或 Command 加滚轮缩放" @wheel="wheel" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up" @click="canvasClick" @dblclick="event => { if (!(event.target as Element).closest('button, .md-node')) fit() }" @keydown="keyboard">
      <div class="md-phase">{{ playback.phase || 'Mermaid 图表' }}</div>
      <div class="md-position" :style="{ transform: `translate(${x}px, ${y}px) scale(${scale})` }"><div ref="graph" class="md-graph" role="group" aria-label="可交互 Mermaid 图表" v-html="svg" /></div>
      <p v-if="loading || !svg && !error" class="md-message" role="status">正在绘制图表…</p><p v-else-if="error && !svg" class="md-message" role="alert">{{ error }}</p>
      <button v-if="fullScreen" type="button" class="md-exit" @click="fullscreen">退出全屏</button>
      <div class="md-zoom" aria-label="画布缩放"><button type="button" aria-label="缩小图表" @click="zoom(scale / 1.2)">−</button><button type="button" aria-label="恢复图表大小" @click="fit">{{ percent }}%</button><button type="button" aria-label="放大图表" @click="zoom(scale * 1.2)">+</button></div>
    </div>
    <div class="md-hint">拖动平移 · Ctrl/⌘ + 滚轮缩放<span v-if="playback.total"> · 光点仅示意连接方向</span></div>
    <p v-if="error && svg" class="md-description" role="status">{{ error }}</p>
    <div v-if="playback.selected" class="md-selection"><strong>{{ playback.selected }}</strong><span v-for="connection in playback.connections" :key="connection">{{ connection }}</span></div>
    <details :open="!!error"><summary>查看图表源码</summary><pre><code>{{ source }}</code></pre></details>
  </figure>
</template>

<style src="./mermaid-diagram.css"></style>
