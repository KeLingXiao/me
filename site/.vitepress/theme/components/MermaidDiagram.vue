<script setup lang="ts">
import {computed, nextTick, onMounted, onBeforeUnmount, ref, watch} from 'vue';
import {useData} from 'vitepress';
import {diagramPalette, renderMermaid, type DiagramStyle} from './mermaid';
import {createDiagramPlayer, emptyPlayback} from './diagram-player';
import {
  measureDiagram,
  readableDiagramLayout,
  type DiagramSize,
} from './diagram-sizing';

const props = defineProps<{source: string}>();
const {isDark} = useData();
const root = ref<HTMLElement>(),
  canvas = ref<HTMLElement>(),
  viewport = ref<HTMLElement>(),
  graph = ref<HTMLElement>(),
  graphFrame = ref<HTMLElement>();
const svg = ref(''),
  error = ref(''),
  loading = ref(false),
  look = ref<DiagramStyle>('modern');
const direction = ref<'LR' | 'TB'>();
const sourceDirection = computed(
  () =>
    props.source.match(/^(\s*(?:flowchart|graph))\s+(LR|RL|TB|TD|BT)\b/m)?.[2],
);
const horizontal = computed(() =>
  ['LR', 'RL'].includes(direction.value || sourceDirection.value || ''),
);
const renderSource = computed(() =>
  direction.value
    ? props.source.replace(
        /^(\s*(?:flowchart|graph))\s+(LR|RL|TB|TD|BT)\b/m,
        (_, head) => `${head} ${direction.value}`,
      )
    : props.source,
);
const playback = ref(emptyPlayback());
const styles: {value: DiagramStyle; label: string}[] = [
  {value: 'modern', label: '现代'},
  {value: 'classic', label: '经典'},
  {value: 'sketch', label: '手绘'},
];
const scale = ref(1),
  fitScale = ref(1),
  canvasHeight = ref(240);
const viewportWidth = ref(0),
  viewportHeight = ref(0);
const naturalSize = ref<DiagramSize>({width: 0, height: 0, smallestText: 14});
const dragging = ref(false),
  fullScreen = ref(false);
let player: ReturnType<typeof createDiagramPlayer> | undefined;
let activated = false,
  mounted = false,
  request = 0,
  originalSvg = '',
  autoFit = true;
let observer: IntersectionObserver | undefined,
  resize: ResizeObserver | undefined;
let pointer:
  {id: number; x: number; y: number; left: number; top: number} | undefined;
let zoomRequest = 0;
let moved = false;
const percent = computed(() =>
  Math.round((scale.value / fitScale.value) * 100),
);
const contentWidth = computed(() =>
  Math.max(
    viewportWidth.value,
    Math.ceil(naturalSize.value.width * scale.value),
  ),
);
const contentHeight = computed(() =>
  Math.max(
    viewportHeight.value,
    Math.ceil(naturalSize.value.height * scale.value + 96),
  ),
);
const needsScroll = computed(
  () =>
    contentWidth.value > viewportWidth.value + 1 ||
    contentHeight.value > viewportHeight.value + 1,
);
function fit() {
  const area = viewport.value,
    size = naturalSize.value;
  if (!size.width || !size.height || !area || !area.clientWidth) return;
  const layout = readableDiagramLayout(size, area.clientWidth);
  fitScale.value = scale.value = layout.scale;
  canvasHeight.value = layout.height;
  autoFit = true;
  const current = ++zoomRequest;
  nextTick(() => {
    if (current === zoomRequest && viewport.value) {
      viewport.value.scrollLeft = 0;
      viewport.value.scrollTop = 0;
    }
  });
}
function zoom(value: number, anchorX = 0, anchorY = 0) {
  const area = viewport.value,
    frame = graphFrame.value;
  if (!area || !frame || !naturalSize.value.width) return;
  const areaBox = area.getBoundingClientRect(),
    frameBox = frame.getBoundingClientRect();
  const actualScale = frameBox.width / naturalSize.value.width;
  const clientX = areaBox.left + area.clientWidth / 2 + anchorX,
    clientY = areaBox.top + area.clientHeight / 2 + anchorY;
  const pointX = (clientX - frameBox.left) / actualScale,
    pointY = (clientY - frameBox.top) / actualScale;
  const next = Math.max(
    fitScale.value * 0.35,
    Math.min(fitScale.value * 5, value),
  );
  scale.value = next;
  autoFit = false;
  const current = ++zoomRequest;
  nextTick(() => {
    if (current !== zoomRequest || !viewport.value || !graphFrame.value) return;
    const box = graphFrame.value.getBoundingClientRect();
    viewport.value.scrollLeft += box.left + pointX * next - clientX;
    viewport.value.scrollTop += box.top + pointY * next - clientY;
  });
}
function wheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey && !fullScreen.value) return;
  event.preventDefault();
  const box = viewport.value!.getBoundingClientRect();
  zoom(
    scale.value * Math.exp(-event.deltaY * 0.001),
    event.clientX - box.left - viewport.value!.clientWidth / 2,
    event.clientY - box.top - viewport.value!.clientHeight / 2,
  );
}
function down(event: PointerEvent) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    !(event.target instanceof Element) ||
    event.target.closest('button, .md-node')
  )
    return;
  moved = false;
  dragging.value = true;
  pointer = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    left: viewport.value!.scrollLeft,
    top: viewport.value!.scrollTop,
  };
  viewport.value!.setPointerCapture(event.pointerId);
  event.preventDefault();
}
function move(event: PointerEvent) {
  if (pointer?.id !== event.pointerId) return;
  moved ||=
    Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 4;
  viewport.value!.scrollLeft = pointer.left + pointer.x - event.clientX;
  viewport.value!.scrollTop = pointer.top + pointer.y - event.clientY;
  autoFit = false;
}
function up(event?: PointerEvent) {
  if (!pointer || (event && event.pointerId !== pointer.id)) return;
  const id = pointer.id;
  pointer = undefined;
  dragging.value = false;
  if (viewport.value?.hasPointerCapture(id))
    viewport.value.releasePointerCapture(id);
}
function canvasClick(event: MouseEvent) {
  if (
    !moved &&
    event.target instanceof Element &&
    !event.target.closest('button, .md-node')
  )
    player?.leave();
  moved = false;
}
function keyboard(event: KeyboardEvent) {
  if (event.key === 'Escape') player?.leave();
  if (event.target !== viewport.value) return;
  if (event.key === '0') fit();
  else if (event.key === '+' || event.key === '=') zoom(scale.value * 1.2);
  else if (event.key === '-') zoom(scale.value / 1.2);
  else return;
  event.preventDefault();
}
async function fullscreen() {
  try {
    if (fullScreen.value) await document.exitFullscreen();
    else await canvas.value?.requestFullscreen();
  } catch {
    error.value = '当前浏览器无法进入全屏，可使用缩放按钮查看图表。';
  }
}
function syncFullscreen() {
  fullScreen.value = document.fullscreenElement === canvas.value;
  nextTick(fit);
}
function download() {
  if (!originalSvg) return;
  const url = URL.createObjectURL(
    new Blob([originalSvg], {type: 'image/svg+xml;charset=utf-8'}),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `diagram-${look.value}.svg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function draw() {
  if (!mounted || !activated || !root.value) return;
  const current = ++request;
  player?.dispose();
  player = undefined;
  up();
  loading.value = true;
  error.value = '';
  playback.value = emptyPlayback();
  try {
    const result = await renderMermaid(
      renderSource.value,
      isDark.value,
      look.value,
      diagramPalette(root.value),
    );
    if (!mounted || current !== request) return;
    svg.value = originalSvg = result.svg;
    await nextTick();
    if (!mounted || current !== request) return;
    const element = graph.value!.querySelector('svg')!;
    scale.value = 1;
    element.style.maxWidth = 'none';
    element.style.width = `${element.viewBox.baseVal.width}px`;
    element.style.height = `${element.viewBox.baseVal.height}px`;
    await nextTick();
    if (!mounted || current !== request) return;
    player = createDiagramPlayer(element, viewport.value!, (value) => {
      playback.value = value;
    });
    element.style.width = `${element.viewBox.baseVal.width}px`;
    element.style.height = `${element.viewBox.baseVal.height}px`;
    naturalSize.value = measureDiagram(element);
    fit();
  } catch {
    if (!mounted || current !== request) return;
    player?.dispose();
    player = undefined;
    svg.value = originalSvg = '';
    error.value = '图表无法渲染，请检查 Mermaid 语法。';
  } finally {
    if (mounted && current === request) loading.value = false;
  }
}
watch(
  () => props.source,
  () => {
    direction.value = undefined;
  },
);
watch([renderSource, isDark, look], draw);
onMounted(() => {
  mounted = true;
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !activated) {
        activated = true;
        observer?.disconnect();
        draw();
      }
    },
    {rootMargin: '200px'},
  );
  observer.observe(root.value!);
  resize = new ResizeObserver(() => {
    viewportWidth.value = viewport.value!.clientWidth;
    viewportHeight.value = viewport.value!.clientHeight;
    if (autoFit) fit();
  });
  resize.observe(viewport.value!);
  document.addEventListener('fullscreenchange', syncFullscreen);
});
onBeforeUnmount(() => {
  mounted = false;
  request++;
  zoomRequest++;
  player?.dispose();
  observer?.disconnect();
  resize?.disconnect();
  up();
  document.removeEventListener('fullscreenchange', syncFullscreen);
});
</script>

<template>
  <figure
    ref="root"
    class="mermaid-diagram vp-raw"
    :data-look="look"
    :aria-busy="loading"
  >
    <div class="md-toolbar">
      <div class="md-styles" role="group" aria-label="图表风格">
        <button
          v-for="style in styles"
          :key="style.value"
          type="button"
          :aria-pressed="look === style.value"
          @click="look = style.value"
        >
          {{ style.label }}
        </button>
      </div>
      <div class="md-tools">
        <button
          v-if="sourceDirection"
          type="button"
          :disabled="!svg || loading"
          @click="direction = horizontal ? 'TB' : 'LR'"
        >
          {{ horizontal ? '纵向布局' : '横向布局' }}</button><button
          type="button"
          :disabled="!svg || loading"
          @click="fit"
        >
          适应画布</button
        ><button type="button" :disabled="!svg || loading" @click="download">
          下载 SVG</button
        ><button type="button" :disabled="!svg || loading" @click="fullscreen">
          全屏
        </button>
      </div>
    </div>
    <div
      ref="canvas"
      class="md-canvas"
      :style="{height: fullScreen ? undefined : `${canvasHeight}px`}"
    >
      <div
        ref="viewport"
        class="md-viewport"
        :class="{'is-dragging': dragging}"
        tabindex="0"
        aria-label="图表画布，拖动查看完整图表，Ctrl 或 Command 加滚轮缩放"
        @wheel="wheel"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="up"
        @lostpointercapture="up"
        @click="canvasClick"
        @dblclick="
          (event) => {
            if (!(event.target as Element).closest('button, .md-node')) fit();
          }
        "
        @keydown="keyboard"
      >
        <div
          class="md-position"
          :style="{width: `${contentWidth}px`, height: `${contentHeight}px`}"
        >
          <div
            ref="graphFrame"
            class="md-graph-frame"
            :style="{
              width: `${naturalSize.width * scale}px`,
              height: `${naturalSize.height * scale}px`,
            }"
          >
            <div
              ref="graph"
              class="md-graph"
              :style="{transform: `scale(${scale})`}"
              role="group"
              aria-label="可交互 Mermaid 图表"
              v-html="svg"
            />
          </div>
        </div>
      </div>
      <div class="md-phase">{{ playback.phase || 'Mermaid 图表' }}</div>
      <p v-if="loading || (!svg && !error)" class="md-message" role="status">
        正在绘制图表…
      </p>
      <p v-else-if="error && !svg" class="md-message" role="alert">
        {{ error }}
      </p>
      <button
        v-if="fullScreen"
        type="button"
        class="md-exit"
        @click="fullscreen"
      >
        退出全屏
      </button>
      <div class="md-zoom" aria-label="画布缩放">
        <button type="button" aria-label="缩小图表" @click="zoom(scale / 1.2)">
          −</button
        ><button type="button" aria-label="恢复图表大小" @click="fit">
          {{ percent }}%</button
        ><button type="button" aria-label="放大图表" @click="zoom(scale * 1.2)">
          +
        </button>
      </div>
    </div>
    <div class="md-hint">
      {{ needsScroll ? '拖拽查看完整图表' : '拖动平移' }} · Ctrl/⌘ +
      滚轮缩放<span v-if="playback.total"> · 光点仅示意连接方向</span>
    </div>
    <p v-if="error && svg" class="md-description" role="status">{{ error }}</p>
    <div v-if="playback.selected" class="md-selection">
      <strong>{{ playback.selected }}</strong><span
        v-for="connection in playback.connections"
        :key="connection"
        >{{ connection }}</span
      >
    </div>
    <details :open="!!error">
      <summary>查看图表源码</summary>
      <pre><code>{{ source }}</code></pre>
    </details>
  </figure>
</template>

<style src="./mermaid-diagram.css"></style>
