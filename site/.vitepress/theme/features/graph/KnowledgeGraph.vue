<script setup lang="ts">
import {computed, ref, markRaw, onMounted, onUnmounted, watch} from 'vue';
import {withBase} from 'vitepress';
import {data} from '../../graph.data.mts';
import {gravityPositions, neighborhood} from './constellation-layout';
import GraphTopicSelect from './GraphTopicSelect.vue';
import {createDragSimulation} from './graph-drag';
import {pinchCamera, type GraphPoint} from './graph-gesture';
import {topics} from '../../../shared/topics';
import {getArticleIndex} from '../../article-index';
import {data as articles} from '../../page-previews.data.mts';
import {useLearning, loadLearning} from '../reader/learning';
const {entry} = useLearning();
const selected = ref(''),
  gravity = ref(false),
  query = ref(''),
  category = ref(''),
  isolated = ref(false),
  showEdges = ref(true);
const scale = ref(1),
  offset = markRaw({x: 0, y: 0}),
  camera = ref<SVGGElement>(),
  svg = ref<SVGSVGElement>(),
  stage = ref<HTMLElement>();
const nodes = markRaw(data.nodes.map((node, index) => ({...node, index})));

type Node = (typeof nodes)[number];
const lookup = new Map(nodes.map((n) => [n.id, n]));
const original = new Map(nodes.map((n) => [n.id, {x: n.x, y: n.y}]));
const baseline = new Map(nodes.map((n) => [n.id, {x: n.x, y: n.y}]));
const colors = [
  '#a2f4eb',
  '#a8daff',
  '#e3eaff',
  '#e1bcff',
  '#ffe5a6',
  '#bec4ff',
  '#9de8ff',
];
const color = (n: Node) =>
  colors[
    Math.max(
      0,
      topics.findIndex((t) => t.id === n.topic),
    )
  ];
const radius = (n: Node) => Math.min(7.5, 3 + Math.sqrt(n.degree) * 0.9);
const active = computed(() => lookup.get(selected.value));
const rings = computed(() => neighborhood(selected.value, data.edges));
const related = computed(() =>
  nodes.filter((n) => rings.value.first.has(n.id)),
);
const articlesByPath = getArticleIndex(articles);
const details = computed(() =>
  active.value ? articlesByPath.get(active.value.url) : undefined,
);
const visibleNodes = computed(() =>
  nodes.filter(
    (n) =>
      (!category.value || n.topic === category.value) &&
      (!query.value ||
        n.title.toLowerCase().includes(query.value.trim().toLowerCase())) &&
      (!isolated.value || n.degree === 0) &&
      (!gravity.value ||
        n.id === selected.value ||
        rings.value.first.has(n.id) ||
        rings.value.second.has(n.id)),
  ),
);
const visibleIds = computed(() => new Set(visibleNodes.value.map((n) => n.id)));
const visibleEdges = computed(() =>
  data.edges.filter(
    (e) => visibleIds.value.has(e.from) && visibleIds.value.has(e.to),
  ),
);
const connected = (e: {from: string; to: string}) =>
  !!selected.value && (e.from === selected.value || e.to === selected.value);
const dim = (n: Node) =>
  !!selected.value &&
  n.id !== selected.value &&
  !rings.value.first.has(n.id) &&
  !(gravity.value && rings.value.second.has(n.id));
// Keep the same graph and interactions on touch devices; cap background work instead.
const lightweight = ref(false);
const reduced = ref(false),
  inView = ref(true),
  hidden = ref(false),
  paused = ref(false);
const motion = computed(
  () => !paused.value && !reduced.value && inView.value && !hidden.value,
);
const decorativeMotion = computed(() => motion.value);
const streams = computed(() =>
  !showEdges.value
    ? []
    : selected.value
      ? visibleEdges.value.filter(connected)
      : visibleEdges.value,
);
const stars = Array.from({length: 150}, (_, i) => ({
  x: (i * 277 + 31) % 1000,
  y: (i * 173 + 47) % 800,
  r: i % 9 === 0 ? 0.85 : 0.45,
  opacity: 0.12 + (i % 5) * 0.045,
}));
let media: MediaQueryList,
  deviceMedia: MediaQueryList,
  observer: IntersectionObserver;
function syncDevice() {
  lightweight.value = deviceMedia.matches;
}
function syncMotion() {
  reduced.value = media.matches;
}
function visibility() {
  hidden.value = document.hidden;
}
// Keep layout anchors separate from animated positions so ambient motion cannot accumulate drift.
let frame = 0,
  lastFrame = 0,
  elapsed = 0;
let simulation: ReturnType<typeof createDragSimulation> | undefined;
let simulationAge = 0;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
function settleReducedSimulation() {
  clearTimeout(settleTimer);
  const current = simulation;
  let remaining = 240;
  const chunk = () => {
    if (!current || simulation !== current) return;
    const deadline = performance.now() + 4;
    do {
      current.step(1 / 60);
      remaining--;
    } while (remaining > 0 && performance.now() < deadline);
    if (remaining > 0) settleTimer = setTimeout(chunk, 0);
    else finishSimulation();
    paintPositions();
  };
  settleTimer = setTimeout(chunk, 0);
}
function finishSimulation() {
  clearTimeout(settleTimer);
  labelsDirty = true;
  simulation = undefined;
  nodes.forEach((n) => {
    n.vx = n.vy = 0;
    if (!gravity.value) baseline.set(n.id, {x: n.x, y: n.y});
  });
}
let layoutTween:
  | {
      start: number;
      from: Map<string, {x: number; y: number}>;
      to: Map<string, {x: number; y: number}>;
    }
  | undefined;
let focusSnapshot: Map<string, {x: number; y: number}> | undefined;
function requestFrame() {
  if (
    !frame &&
    (pendingMove ||
      pendingPinch ||
      (motion.value &&
        (simulation || layoutTween || (!selected.value && !gravity.value))))
  )
    frame = requestAnimationFrame(animate);
}
let interval = 1000 / 30,
  sampleTime = 0,
  slowFrames = 0,
  samples = 0;
function adaptCadence(now: number) {
  if (!motion.value || drag || pinch || !lightweight.value) {
    sampleTime = 0;
    return;
  }
  const gap = now - sampleTime;
  if (sampleTime && gap > 0 && gap < 250) {
    if (gap > 24) slowFrames++;
    if (++samples >= 36) {
      if (slowFrames > 10) interval = Math.min(1000 / 15, interval + 1000 / 60);
      else if (slowFrames < 3)
        interval = Math.max(1000 / 30, interval - 1000 / 60);
      slowFrames = samples = 0;
    }
  }
  sampleTime = now;
}
function animate(now: number) {
  adaptCadence(now);
  frame = 0;
  if (pinch) {
    applyPinch();
    lastFrame = 0;
    return;
  }
  const nodeMoved = applyPendingMove();
  // Panning moves one group; it needs no node physics or coordinate writes.
  if (drag && !drag.node) {
    lastFrame = 0;
    return;
  }
  if (!motion.value) {
    if (nodeMoved) paintPositions(drag?.node);
    lastFrame = 0;
    return;
  }
  // Always consume direct input at display rate; cap mobile physics and ambient
  // drawing to 30 fps while retaining the same layout and motion behavior.
  if (
    (lightweight.value || (!simulation && !layoutTween && !drag)) &&
    lastFrame &&
    now - lastFrame < (lightweight.value ? interval : 1000 / 30) - 0.8
  ) {
    if (nodeMoved) paintPositions(drag?.node);
    requestFrame();
    return;
  }
  const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.04) : 0;
  lastFrame = now;
  if (simulation) {
    simulationAge += dt;
    const movement = simulation.step(dt, drag?.node?.id);
    if (
      !drag &&
      ((movement < 0.025 && simulationAge > 0.3) || simulationAge > 8)
    )
      finishSimulation();
  } else if (!drag) {
    if (layoutTween) {
      if (!layoutTween.start) layoutTween.start = now;
      const progress = Math.min(1, (now - layoutTween.start) / 750);
      const ease = 1 - Math.pow(1 - progress, 3);
      for (const n of nodes) {
        const from = layoutTween.from.get(n.id),
          to = layoutTween.to.get(n.id);
        if (from && to) {
          n.x = progress === 1 ? to.x : from.x + (to.x - from.x) * ease;
          n.y = progress === 1 ? to.y : from.y + (to.y - from.y) * ease;
        }
      }
      if (progress === 1) {
        layoutTween = undefined;
        labelsDirty = true;
      }
    } else if (!selected.value && !gravity.value) {
      elapsed += dt;
      // Damped springs give the original force layout its floating, settling movement.
      visibleNodes.value.forEach((n) => {
        const i = n.index;
        const anchor = baseline.get(n.id)!;
        const tx = anchor.x + Math.sin(elapsed * 0.32 + i * 2.4) * 6;
        const ty = anchor.y + Math.cos(elapsed * 0.27 + i * 1.7) * 5;
        const step = dt * 60;
        n.vx = (n.vx + (tx - n.x) * 0.025 * step) * Math.pow(0.82, step);
        n.vy = (n.vy + (ty - n.y) * 0.025 * step) * Math.pow(0.82, step);
        n.x += n.vx * step;
        n.y += n.vy * step;
      });
    }
  }
  paintPositions();
  if (simulation || layoutTween || (!selected.value && !gravity.value))
    requestFrame();
  else lastFrame = 0;
}
function moveTo(positions: Map<string, {x: number; y: number}>) {
  if (simulation) finishSimulation();
  nodes.forEach((n) => {
    n.vx = n.vy = 0;
  });
  if (!motion.value) {
    layoutTween = undefined;
    nodes.forEach((n) => {
      const p = positions.get(n.id);
      if (p) Object.assign(n, p);
    });
    paintPositions();
    return;
  }
  layoutTween = {
    start: 0,
    from: new Map(nodes.map((n) => [n.id, {x: n.x, y: n.y}])),
    to: positions,
  };
  requestFrame();
}
function restore() {
  moveTo(focusSnapshot ?? baseline);
  focusSnapshot = undefined;
}
function focusLayout() {
  if (gravity.value) moveTo(gravityPositions(selected.value, data.edges));
}
function choose(id: string) {
  if (simulation) finishSimulation();
  // Freeze the network exactly where it is when selecting; only Gravity rearranges it.
  if (!gravity.value) layoutTween = undefined;
  nodes.forEach((n) => {
    n.vx = n.vy = 0;
  });
  selected.value = id;
  focusLayout();
}
function toggleGravity() {
  if (!selected.value) return;
  gravity.value = !gravity.value;
  if (gravity.value) {
    focusSnapshot = new Map(nodes.map((n) => [n.id, {x: n.x, y: n.y}]));
    scale.value = 1;
    offset.x = offset.y = 0;
    paintCamera();
    focusLayout();
  } else restore();
}
watch([motion, selected, gravity], () => {
  cancelAnimationFrame(frame);
  frame = 0;
  lastFrame = 0;
  if (!motion.value && layoutTween) {
    const positions = layoutTween.to;
    layoutTween = undefined;
    nodes.forEach((n) => {
      const p = positions.get(n.id);
      if (p) Object.assign(n, p);
    });
  }
  if (
    motion.value &&
    (simulation || layoutTween || (!selected.value && !gravity.value))
  )
    requestFrame();
});
function clear() {
  if (gravity.value) {
    gravity.value = false;
    restore();
  }
  selected.value = '';
}
watch([category, query, isolated], clear);
function reset() {
  simulation = undefined;
  clear();
  layoutTween = undefined;
  elapsed = 0;
  nodes.forEach((n) => {
    n.vx = n.vy = 0;
  });
  query.value = '';
  category.value = '';
  isolated.value = false;
  showEdges.value = true;
  scale.value = 1;
  offset.x = offset.y = 0;
  paintCamera();
  labelsDirty = true;
  nodes.forEach((n) => {
    Object.assign(n, original.get(n.id));
    baseline.set(n.id, {x: n.x, y: n.y});
  });
  paintPositions();
  requestFrame();
}
function label(n: Node) {
  return n.title.length > 16 ? n.title.slice(0, 16) + '…' : n.title;
}
let cameraTransform = '';
function paintCamera() {
  const transform = `translate(${offset.x} ${offset.y}) translate(500 400) scale(${scale.value}) translate(-500 -400)`;
  if (transform === cameraTransform) return;
  labelsDirty = true;
  cameraTransform = transform;
  camera.value?.setAttribute('transform', transform);
  paintPositions();
}
watch(scale, paintCamera, {flush: 'post'});
// Cache the root SVG transform once per gesture, before any position writes.
function point(e: PointerEvent, matrix: DOMMatrix | undefined) {
  return matrix
    ? {
        x: matrix.a * e.clientX + matrix.c * e.clientY + matrix.e,
        y: matrix.b * e.clientX + matrix.d * e.clientY + matrix.f,
      }
    : {x: e.clientX, y: e.clientY};
}
const pointers = new Map<number, GraphPoint>();
let gestureMatrix: DOMMatrix | undefined;
let pinch: Parameters<typeof pinchCamera>[0] | undefined;
let pendingPinch = false;
function applyPinch() {
  if (!pinch || !pendingPinch || pointers.size < 2) return;
  pendingPinch = false;
  const [a, b] = pointers.values();
  const next = pinchCamera(pinch, a, b);
  scale.value = next.scale;
  offset.x = next.x;
  offset.y = next.y;
  paintCamera();
}
let pendingMove: {dx: number; dy: number} | undefined;
let drag:
  | {
      matrix?: DOMMatrix;
      scale: number;
      pointer: number;
      x: number;
      y: number;
      ox: number;
      oy: number;
      node?: Node;
      moved: boolean;
    }
  | undefined;
const dragging = ref(false);
function down(e: PointerEvent) {
  if (e.button !== 0 || pointers.size >= 2) return;
  if (!pointers.size) gestureMatrix = svg.value?.getScreenCTM()?.inverse();
  pointers.set(e.pointerId, point(e, gestureMatrix));
  if (pointers.size === 2) {
    if (applyPendingMove()) paintPositions(drag?.node);
    if (simulation) finishSimulation();
    layoutTween = undefined;
    const [a, b] = pointers.values();
    pinch = {
      center: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2},
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      scale: scale.value,
      offset: {...offset},
    };
    drag = undefined;
    dragging.value = true;
    svg.value?.setPointerCapture(e.pointerId);
    return;
  }
  if (pinch) return;
  const id = (e.target as Element)
    .closest('[data-node]')
    ?.getAttribute('data-node');
  const node = id ? lookup.get(id) : undefined,
    matrix = gestureMatrix,
    p = point(e, matrix);
  if (!node) {
    if (simulation) finishSimulation();
    layoutTween = undefined;
  }
  // A click selects without changing any coordinates; movement alone starts a drag.
  pendingMove = undefined;
  drag = {
    matrix,
    scale: scale.value,
    pointer: e.pointerId,
    x: p.x,
    y: p.y,
    ox: node?.x ?? offset.x,
    oy: node?.y ?? offset.y,
    node,
    moved: false,
  };
  svg.value?.setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, point(e, gestureMatrix));
  if (pinch) {
    pendingPinch = true;
    requestFrame();
    return;
  }
  if (!drag || drag.pointer !== e.pointerId) return;
  const p = point(e, drag.matrix),
    dx = p.x - drag.x,
    dy = p.y - drag.y;
  if (Math.hypot(dx, dy) < 4 && !drag.moved && !pendingMove) return;
  // Pointer events can arrive much faster than the display refresh rate.
  pendingMove = {dx, dy};
  requestFrame();
}
function applyPendingMove() {
  const move = pendingMove;
  pendingMove = undefined;
  if (!move || !drag) return false;
  if (!drag.moved && drag.node) {
    layoutTween = undefined;
    simulation = createDragSimulation(visibleNodes.value, visibleEdges.value);
    simulationAge = 0;
  }
  drag.moved = true;
  dragging.value = true;
  if (drag.node) {
    drag.node.x = Math.max(35, Math.min(965, drag.ox + move.dx / drag.scale));
    drag.node.y = Math.max(35, Math.min(765, drag.oy + move.dy / drag.scale));
    drag.node.vx = drag.node.vy = 0;
    return true;
  }
  offset.x = drag.ox + move.dx;
  offset.y = drag.oy + move.dy;
  paintCamera();
  return false;
}
function up(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  if (pinch) {
    applyPinch();
    pointers.delete(e.pointerId);
    pinch = undefined;
    pendingPinch = false;
    const remaining = pointers.entries().next().value;
    if (remaining) {
      const [pointer, p] = remaining;
      drag = {
        pointer,
        matrix: gestureMatrix,
        scale: scale.value,
        x: p.x,
        y: p.y,
        ox: offset.x,
        oy: offset.y,
        moved: true,
      };
    } else {
      dragging.value = false;
      requestFrame();
    }
    if (svg.value?.hasPointerCapture(e.pointerId))
      svg.value.releasePointerCapture(e.pointerId);
    return;
  }
  pointers.delete(e.pointerId);
  if (!drag || drag.pointer !== e.pointerId) return;
  if (applyPendingMove()) paintPositions(drag.node);
  const previous = drag;
  drag = undefined;
  dragging.value = false;
  if (e.type !== 'pointercancel' && !previous.moved) {
    if (previous.node) choose(previous.node.id);
    else clear();
  }
  if (previous.moved && previous.node && simulation) {
    simulationAge = 0;
    if (reduced.value) {
      settleReducedSimulation();
    } else requestFrame();
  }
  requestFrame();
  if (svg.value?.hasPointerCapture(e.pointerId))
    svg.value.releasePointerCapture(e.pointerId);
}

function path(e: {from: string; to: string}) {
  const a = lookup.get(e.from)!,
    b = lookup.get(e.to)!;
  return `M${a.x} ${a.y}L${b.x} ${b.y}`;
}
type NodePaint = {
  outside?: boolean;
  label?: SVGTextElement | null;
  element: SVGGElement;
  node: Node;
  x?: number;
  y?: number;
};
type EdgePaint = {
  outside?: boolean;
  element: SVGPathElement;
  a: Node;
  b: Node;
  value?: string;
};
let nodePaints: NodePaint[] = [];
let edgePaints: EdgePaint[] = [];
const nodePaintById = new Map<string, NodePaint>();
const edgePaintByNode = new Map<string, EdgePaint[]>();
let labelsDirty = true;
let viewportScale = 1,
  halfWidth = 500,
  halfHeight = 400;
let stageResize: ResizeObserver | undefined;
function measureStage() {
  if (!svg.value) return;
  const {clientWidth: w, clientHeight: h} = svg.value;
  if (!w || !h) return;
  labelsDirty = true;
  viewportScale = Math.min(w / 1000, h / 800);
  halfWidth = w / (2 * viewportScale);
  halfHeight = h / (2 * viewportScale);
  paintPositions();
}
function paintPositions(movedNode?: Node) {
  const zoom = scale.value;
  const left = 500 - (halfWidth + offset.x) / zoom,
    right = 500 + (halfWidth - offset.x) / zoom;
  const top = 400 - (halfHeight + offset.y) / zoom,
    bottom = 400 + (halfHeight - offset.y) / zoom;
  const font = Math.max(13, Math.min(32, 11 / (zoom * viewportScale)));
  const occupied: {x: number; y: number; w: number}[] = [];
  const prioritize = (item: NodePaint) =>
    !!selected.value &&
    (item.node.id === selected.value || rings.value.first.has(item.node.id));
  const labels = lightweight.value && !movedNode && labelsDirty;
  if (labels) labelsDirty = false;
  if (labels && selected.value)
    nodePaints.sort((a, b) => Number(prioritize(b)) - Number(prioritize(a)));

  const single = movedNode ? nodePaintById.get(movedNode.id) : undefined;
  for (const item of movedNode ? (single ? [single] : []) : nodePaints) {
    const {node, element} = item;
    const margin = font * 9;
    const outside =
      node.x < left - margin ||
      node.x > right + margin ||
      node.y < top - 50 ||
      node.y > bottom + 30;
    if (outside !== !!item.outside) {
      item.outside = outside;
      element.style.display = outside ? 'none' : '';
    }
    if (outside) continue;
    if (labels && item.label) {
      const text = item.label;
      const w = Math.min(17, node.title.length) * font * 0.47;
      const hide =
        !prioritize(item) &&
        occupied.some(
          (r) =>
            Math.abs(r.y - node.y) < font * 1.25 &&
            Math.abs(r.x - node.x) < r.w + w,
        );
      if (!hide) occupied.push({x: node.x, y: node.y, w});
      const size = Math.round(font * 2) / 2 + 'px';
      if (text.style.fontSize !== size) text.style.fontSize = size;
      const display = hide ? 'none' : '';
      if (text.style.display !== display) text.style.display = display;
    }
    // Subpixel precision is sufficient for the graph; avoid imperceptible writes.
    const x = Math.round(node.x * 100) / 100,
      y = Math.round(node.y * 100) / 100;
    if (item.x === x && item.y === y) continue;
    item.x = x;
    item.y = y;
    element.setAttribute('transform', `translate(${x} ${y})`);
  }
  for (const item of movedNode
    ? edgePaintByNode.get(movedNode.id) || []
    : edgePaints) {
    const {a, b} = item;
    const outside =
      Math.max(a.x, b.x) < left - 5 ||
      Math.min(a.x, b.x) > right + 5 ||
      Math.max(a.y, b.y) < top - 5 ||
      Math.min(a.y, b.y) > bottom + 5;
    if (outside !== !!item.outside) {
      item.outside = outside;
      item.element.style.display = outside ? 'none' : '';
    }
    if (outside) continue;
    const value = `M${Math.round(a.x * 100) / 100} ${Math.round(a.y * 100) / 100}L${Math.round(b.x * 100) / 100} ${Math.round(b.y * 100) / 100}`;
    if (item.value === value) continue;
    item.value = value;
    item.element.setAttribute('d', value);
  }
}
function collectElements() {
  labelsDirty = true;
  nodePaintById.clear();
  edgePaintByNode.clear();
  nodePaints = [
    ...(svg.value?.querySelectorAll<SVGGElement>('[data-node]') || []),
  ].flatMap((element) => {
    const node = lookup.get(element.dataset.node!);
    if (!node) return [];
    const item = {
      element,
      node,
      label: element.querySelector?.('text'),
      outside: element.style?.display === 'none',
    };
    if (item.label && !lightweight.value) {
      item.label.style.display = '';
      item.label.style.fontSize = '';
    }
    nodePaintById.set(node.id, item);
    return [item];
  });
  edgePaints = [
    ...(svg.value?.querySelectorAll<SVGPathElement>('path[data-from]') || []),
  ].flatMap((element) => {
    const a = lookup.get(element.dataset.from!),
      b = lookup.get(element.dataset.to!);
    if (!a || !b) return [];
    const item = {element, a, b, outside: element.style?.display === 'none'};
    for (const node of [a, b]) {
      const adjacent = edgePaintByNode.get(node.id) || [];
      adjacent.push(item);
      edgePaintByNode.set(node.id, adjacent);
    }
    return [item];
  });
  paintPositions();
}
// Recollect only when the SVG node/path sets change, after Vue patches them.
watch(
  [
    visibleNodes,
    visibleEdges,
    showEdges,
    streams,
    decorativeMotion,
    lightweight,
    selected,
  ],
  collectElements,
  {
    flush: 'post',
  },
);
// Selecting changes decorative children but never the position element sets.
onMounted(() => {
  collectElements();
  measureStage();
  stageResize = new ResizeObserver(measureStage);
  if (svg.value) stageResize.observe(svg.value);
  loadLearning();
  media = matchMedia('(prefers-reduced-motion: reduce)');
  syncMotion();
  deviceMedia = matchMedia('(max-width: 767px), (pointer: coarse)');
  syncDevice();
  deviceMedia.addEventListener('change', syncDevice);
  media.addEventListener('change', syncMotion);
  visibility();
  document.addEventListener('visibilitychange', visibility);
  observer = new IntersectionObserver(([e]) => {
    inView.value = e.isIntersecting;
  });
  if (stage.value) observer.observe(stage.value);
  requestFrame();
  const id = new URLSearchParams(location.search).get('article');
  if (id && lookup.has(id)) choose(id);
});
onUnmounted(() => {
  clearTimeout(settleTimer);
  cancelAnimationFrame(frame);
  pendingMove = undefined;
  stageResize?.disconnect();
  pointers.clear();
  pinch = undefined;
  drag = undefined;
  media?.removeEventListener('change', syncMotion);
  deviceMedia?.removeEventListener('change', syncDevice);
  document.removeEventListener('visibilitychange', visibility);
  observer?.disconnect();
});
</script>
<template>
  <main class="knowledge-graph">
    <header class="graph-heading">
      <div>
        <span class="eyebrow">A CONSTELLATION OF IDEAS</span>
        <h1>知识图谱</h1>
        <p>
          {{ nodes.length }} 篇文章 · {{ data.edges.length }} 条真实关联 ·
          在知识之间发现连接
        </p>
      </div>
      <input
        v-model="query"
        type="search"
        placeholder="查找一颗知识星点…"
        aria-label="查找文章"
      />
    </header>
    <div class="graph-toolbar">
      <GraphTopicSelect v-model="category" /><label class="graph-check"
        ><input v-model="isolated" type="checkbox" /><span
          class="check-mark"
          aria-hidden="true"
        />仅看未关联文章</label
      ><label class="graph-check"
        ><input v-model="showEdges" type="checkbox" /><span
          class="check-mark"
          aria-hidden="true"
        />关联连线</label
      ><button
        class="gravity-toggle"
        :disabled="!selected"
        :aria-pressed="gravity"
        @click="toggleGravity"
      >
        {{ gravity ? '退出专注' : 'Gravity · 专注' }}</button
      ><span class="graph-count" role="status"
        >{{ gravity ? '引力聚焦' : selected ? '原位高亮' : '完整知识网络' }} ·
        {{ visibleNodes.length }} 篇</span
      >
    </div>
    <div class="graph-workspace">
      <section
        ref="stage"
        class="graph-stage"
        aria-label="知识星群网络"
        :class="{
          'has-selection': selected,
          'is-gravity': gravity,
          'motion-active': decorativeMotion,
          'is-lightweight': lightweight,
        }"
      >
        <div class="graph-controls">
          <button @click="scale = Math.min(3, scale + 0.2)" aria-label="放大">
            ＋</button
          ><button
            @click="scale = Math.max(0.5, scale - 0.2)"
            aria-label="缩小"
          >
            −</button
          ><button @click="reset">复位</button
          ><button
            :aria-label="paused ? '播放图谱动画' : '暂停图谱动画'"
            :aria-pressed="paused"
            @click="paused = !paused"
          >
            {{ paused ? '▶' : 'Ⅱ' }}
          </button>
        </div>
        <svg
          ref="svg"
          viewBox="0 0 1000 800"
          :class="{dragging}"
          @pointerdown="down"
          @pointermove="move"
          @pointerup="up"
          @pointercancel="up"
          @lostpointercapture="up"
          @keydown.esc="clear"
          @wheel.prevent="
            scale = Math.max(0.5, Math.min(3, scale - $event.deltaY * 0.001))
          "
        >
          <defs>
            <radialGradient id="constellation-nebula">
              <stop stop-color="#263155" stop-opacity=".35" />
              <stop offset="1" stop-color="#07080c" stop-opacity="0" />
            </radialGradient>
            <radialGradient
              v-for="(tint, i) in colors"
              :key="tint"
              :id="`constellation-halo-${i}`"
            >
              <stop :stop-color="tint" stop-opacity=".8" />
              <stop offset=".35" :stop-color="tint" stop-opacity=".35" />
              <stop offset="1" :stop-color="tint" stop-opacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            cx="510"
            cy="420"
            rx="570"
            ry="470"
            fill="url(#constellation-nebula)"
          />
          <g class="background-stars" aria-hidden="true">
            <circle
              v-for="(s, i) in stars"
              :key="i"
              :cx="s.x"
              :cy="s.y"
              :r="s.r"
              fill="#b9c8fa"
              :opacity="s.opacity"
            />
          </g>
          <g
            ref="camera"
            :transform="`translate(${offset.x} ${offset.y}) translate(500 400) scale(${scale}) translate(-500 -400)`"
          >
            <g v-if="gravity" class="gravity-rings" aria-hidden="true">
              <ellipse cx="500" cy="400" rx="190" ry="170" />
              <ellipse cx="500" cy="400" rx="350" ry="310" />
              <text x="510" y="224">一级关联</text>
              <text x="510" y="82">二级关联</text>
            </g>
            <g v-if="showEdges" class="graph-lines">
              <path
                v-for="e in visibleEdges"
                :key="e.from + '|' + e.to"
                :d="path(e)"
                :data-from="e.from"
                :data-to="e.to"
                :class="{
                  connected: connected(e),
                  faded: selected && !connected(e),
                  prerequisite: e.kind === 'prerequisite',
                }"
              />
            </g>
            <g v-if="decorativeMotion" class="light-streams" aria-hidden="true">
              <path
                v-for="(e, i) in streams"
                :key="e.from + '|' + e.to"
                :d="path(e)"
                :data-from="e.from"
                :data-to="e.to"
                pathLength="100"
                :style="{
                  animationDuration: `${3 + (i % 4)}s`,
                  animationDelay: `${-(i % 5)}s`,
                }"
              />
            </g>
            <g
              v-for="n in visibleNodes"
              :key="n.id"
              :data-node="n.id"
              tabindex="0"
              role="button"
              :aria-label="n.title"
              :aria-pressed="selected === n.id"
              :class="{
                dim: dim(n),
                chosen: selected === n.id,
                neighbor: rings.first.has(n.id),
              }"
              :style="{
                '--star-color': color(n),
                '--pulse-delay': `${-(n.index % 7) * 0.6}s`,
              }"
              :transform="`translate(${n.x} ${n.y})`"
              @keydown.enter="choose(n.id)"
              @keydown.space.prevent="choose(n.id)"
            >
              <circle class="node-hit" r="19" />
              <circle
                class="node-halo"
                :r="radius(n) * 2.8"
                :fill="`url(#constellation-halo-${colors.indexOf(color(n))})`"
              />
              <circle
                v-if="selected === n.id"
                class="selection-ring"
                :r="radius(n) + 10"
              />
              <circle
                class="node-dot"
                :r="radius(n) + (selected === n.id ? 1.5 : 0)"
              />
              <text :y="radius(n) + 18" text-anchor="middle">
                {{ label(n) }}
              </text>
              <title>{{ n.title }}</title>
            </g>
          </g>
        </svg>
        <div class="graph-help">
          <span>{{
            gravity
              ? '一级关联围绕中心 · 二级关联分布于外围'
              : lightweight
                ? '点击星点查看关联 · 单指拖动 · 双指缩放'
                : '点击星点原位高亮 · 拖动节点或空白处 · 滚轮缩放'
          }}</span><button v-if="selected" @click="clear">取消选择 ×</button>
        </div>
      </section>
      <aside>
        <template v-if="active"
          ><small>{{ active.group }}</small>
          <h2>{{ active.title }}</h2>
          <p>{{ details?.summary }}</p>
          <p>
            <span v-if="entry(active.url)?.status === 'done'">已掌握 · </span>约
            {{ details?.minutes || 1 }} 分钟
          </p>
          <a class="primary-action graph-read" :href="withBase(active.url)"
            >阅读文章 ↗</a
          ><button
            class="focus-action"
            :aria-pressed="gravity"
            @click="toggleGravity"
          >
            {{ gravity ? '← 返回完整网络' : '◎ 进入 Gravity 专注' }}
          </button>
          <h3>
            一级关联 <span>{{ related.length }}</span>
          </h3>
          <p v-if="!related.length">
            这篇文章暂时没有关联，仍可进入专注模式阅读。
          </p>
          <button v-for="n in related" :key="n.id" @click="choose(n.id)">
            {{ n.title }} <span>↗</span>
          </button>
          <h3>
            二级关联 <span>{{ rings.second.size }}</span>
          </h3>
          <p>
            选中仅改变光效。主动进入 Gravity 后，才会展开关联知识。
          </p></template
        >
        <template v-else
          ><small>EXPLORE THE UNIVERSE</small>
          <h2>每个知识，都是一颗星。</h2>
          <p>
            星群按知识领域自然分布。点击星点查看真实关联，或选择 Gravity
            探索它的一级与二级知识。
          </p>
          <div class="topic-legend">
            <span v-for="(topic, i) in topics" :key="topic.id"
              ><i :style="{background: colors[i]}" />{{ topic.title }}</span
            >
          </div>
          <h3>{{ query ? '搜索结果' : '全部文章' }}</h3>
          <button v-for="n in visibleNodes" :key="n.id" @click="choose(n.id)">
            {{ n.title }}<span>↗</span>
          </button>
          <p v-if="!visibleNodes.length">
            没有匹配的文章，请调整筛选条件。
          </p></template
        >
      </aside>
    </div>
    <p class="graph-footnote">
      实线 · 文章引用　虚线 · 学习路线建议　星点大小 · 关联数量
    </p>
  </main>
</template>
<style scoped>
.graph-toolbar {
  position: relative;
  z-index: 3;
}
.graph-check {
  position: relative;
  cursor: pointer;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid var(--vp-c-border);
  border-radius: 7px;
  background: #101219;
  transition:
    background 0.15s,
    border-color 0.15s;
  color: #939aaa;
}
.graph-check:hover {
  background: #151a25;
  border-color: #b9c8fa66;
}
.graph-check:has(input:checked) {
  color: #e9ecf3;
}
.graph-check input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.check-mark {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  border: 1px solid #747e9477;
  border-radius: 4px;
  background: #07080c;
}
.graph-check input:checked + .check-mark {
  background: #b9c8fa;
  border-color: #b9c8fa;
}
.graph-check input:checked + .check-mark::after {
  content: '';
  width: 7px;
  height: 4px;
  border-left: 1.5px solid #101219;
  border-bottom: 1.5px solid #101219;
  transform: translateY(-1px) rotate(-45deg);
}
.graph-check:focus-within {
  outline: 2px solid #b9c8fa;
  outline-offset: 3px;
}
.graph-toolbar .gravity-toggle {
  height: 38px;
  padding: 0 13px;
  border-radius: 7px;
  background: #101219;
  font-size: 12px;
}
.graph-toolbar .gravity-toggle:not(:disabled):hover {
  background: #151a25;
  border-color: #b9c8fa66;
}
.graph-toolbar .gravity-toggle[aria-pressed='true'] {
  background: #b9c8fa15;
  border-color: #b9c8fa66;
}

.motion-active .node-halo {
  animation: star-breathe 4.8s ease-in-out var(--pulse-delay, 0s) infinite;
}
.motion-active .background-stars {
  animation: star-twinkle 5s ease-in-out var(--twinkle-delay, 0s) infinite;
}
@keyframes star-breathe {
  0%,
  100% {
    opacity: 0.25;
  }
  50% {
    opacity: 0.65;
  }
}
@keyframes star-twinkle {
  0%,
  100% {
    opacity: 0.1;
  }
  50% {
    opacity: 0.45;
  }
}
@media (prefers-reduced-motion: reduce) {
  .node-halo,
  .background-stars circle {
    animation: none !important;
  }
}

.knowledge-graph {
  max-width: 1600px;
  margin: auto;
  padding: 40px 40px 24px;
}
.graph-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  margin-bottom: 28px;
}
.eyebrow {
  font: 10px var(--vp-font-family-mono);
  letter-spacing: 2px;
}
h1 {
  font-size: 36px;
  font-weight: 600;
  letter-spacing: -0.04em;
  margin: 12px 0;
}
p {
  font-size: 13px;
  line-height: 1.85;
  color: var(--vp-c-text-2);
}
.graph-heading input {
  width: 260px;
}
input[type='search'],
select {
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  background: var(--vp-c-bg-alt);
  padding: 10px 12px;
  color: var(--vp-c-text-1);
  font-size: 13px;
}
input[type='checkbox'] {
  accent-color: #b9c8fa;
}
.graph-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px 24px;
  margin-bottom: 20px;
  font-size: 12px;
  color: var(--vp-c-text-2);
}
.graph-toolbar label {
  display: flex;
  align-items: center;
  gap: 8px;
}
select {
  padding: 8px 28px 8px 10px;
}
.graph-count {
  margin-left: auto;
  color: var(--vp-c-text-3);
}
.gravity-toggle {
  padding: 8px 14px;
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  color: var(--vp-c-brand-1);
}
.gravity-toggle[aria-pressed='true'] {
  background: var(--vp-c-brand-soft);
}
.gravity-toggle:disabled {
  color: #747e94;
  background: #101219;
  border-color: #e1e8ff12;
  cursor: not-allowed;
}
.graph-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}
.graph-stage {
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: #07080c;
}
svg {
  display: block;
  width: 100%;
  height: calc(100dvh - 280px);
  min-height: 600px;
  max-height: 950px;
  touch-action: none;
  cursor: grab;
}
/* Suspend decorative repaints during direct manipulation. */
.dragging .node-halo,
.dragging .light-streams {
  display: none;
}
.dragging .node-dot {
  filter: none;
}
.dragging .background-stars {
  animation-play-state: paused;
}
.dragging,
.dragging [data-node] {
  cursor: grabbing;
}
.graph-lines path {
  stroke: #8da8df;
  stroke-width: 1.25;
  vector-effect: non-scaling-stroke;
  stroke-linecap: round;
  fill: none;
  opacity: 0.58;
  transition:
    opacity 0.25s,
    stroke 0.25s;
}
.graph-lines .prerequisite {
  stroke-dasharray: 4 5;
}
.graph-lines .connected {
  stroke: #b9c8fa;
  stroke-width: 2.2;
  opacity: 1;
}
.graph-lines .faded {
  opacity: 0.14;
}
.light-streams {
  pointer-events: none;
}
[data-node] {
  cursor: pointer;
  transition: opacity 0.25s;
}
.node-hit {
  fill: transparent;
}
.node-halo {
  opacity: 0.6;
  pointer-events: none;
}
.node-dot {
  fill: var(--star-color);
  stroke: #fff;
  stroke-opacity: 0.65;
  stroke-width: 0.7;
}
.chosen .node-dot {
  fill: #fff;
}
.chosen .node-halo {
  opacity: 0.8;
}
.selection-ring {
  fill: none;
  stroke: var(--star-color);
  stroke-width: 0.65;
  opacity: 0.45;
}
.dim {
  opacity: 0.15;
}
text {
  fill: #b7bece;
  font-size: 13px;
  user-select: none;
  paint-order: stroke;
  stroke: #0a0c13;
  stroke-width: 2px;
  stroke-linejoin: round;
}
.chosen text,
.neighbor text {
  fill: #e9ecf3;
}
.chosen text {
  font-weight: 600;
}
[data-node]:focus {
  outline: none;
}
[data-node]:focus-visible .node-hit {
  stroke: #b9c8fa;
  stroke-width: 1;
}
.gravity-rings {
  fill: none;
  stroke: #b9c8fa;
  stroke-width: 0.6;
  stroke-opacity: 0.13;
  stroke-dasharray: 2 7;
  pointer-events: none;
}
.gravity-rings text {
  stroke: none;
  fill: #747e94;
  font-size: 10px;
}
.graph-controls {
  position: absolute;
  top: 16px;
  left: 16px;
  display: flex;
  gap: 4px;
  z-index: 1;
}
.graph-controls button {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  background: #101219bb;
  color: var(--vp-c-text-2);
  font-size: 12px;
}
.graph-controls button:hover {
  color: #b9c8fa;
  border-color: #b9c8fa55;
}
.graph-help {
  position: absolute;
  bottom: 12px;
  left: 20px;
  right: 20px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--vp-c-text-3);
  font-size: 11px;
  pointer-events: none;
}
.graph-help button {
  pointer-events: auto;
  color: var(--vp-c-brand-1);
}
aside {
  padding: 26px 22px;
  border-left: 1px solid var(--vp-c-divider);
  background: #0b0d13;
  max-height: 950px;
  height: calc(100dvh - 280px);
  min-height: 600px;
  overflow: auto;
}
aside small {
  color: var(--vp-c-brand-1);
  font: 10px var(--vp-font-family-mono);
  letter-spacing: 0.5px;
}
aside h2 {
  margin: 12px 0 16px;
  font-size: 19px;
  line-height: 1.6;
  font-weight: 550;
}
aside h3 {
  font-size: 12px;
  margin: 26px 0 10px;
}
aside h3 span {
  color: var(--vp-c-text-3);
  margin-left: 8px;
}
aside p {
  margin-bottom: 12px;
}
aside button {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 11px 4px;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 12px;
  line-height: 1.7;
  text-align: left;
}
aside button:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.graph-read {
  margin: 8px 0 12px;
}
.focus-action {
  color: var(--vp-c-brand-1);
}
.topic-legend {
  display: grid;
  gap: 10px;
  margin: 24px 0;
  color: var(--vp-c-text-2);
  font-size: 11px;
}
.topic-legend span {
  display: flex;
  align-items: center;
  gap: 9px;
}
.topic-legend i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  box-shadow: 0 0 7px currentColor;
}
.graph-footnote {
  margin-top: 14px;
  color: var(--vp-c-text-3);
  font-size: 11px;
}
@media (max-width: 900px) {
  .knowledge-graph {
    padding: 28px 20px;
  }
  .graph-workspace {
    grid-template-columns: minmax(0, 1fr) 240px;
  }
}
@media (max-width: 700px) {
  .graph-controls button {
    min-width: 44px;
    height: 44px;
  }
  .graph-heading {
    align-items: stretch;
    flex-direction: column;
    gap: 16px;
  }
  .graph-heading input {
    width: 100%;
  }
  .graph-workspace {
    grid-template-columns: 1fr;
  }
  svg {
    height: auto;
    min-height: 420px;
    aspect-ratio: 1.1;
  }
  aside {
    height: auto;
    min-height: 0;
    max-height: 380px;
    border-left: 0;
    border-top: 1px solid var(--vp-c-divider);
  }
  .graph-toolbar {
    gap: 12px;
  }
  .graph-count {
    width: 100%;
    margin: 0;
  }
  .graph-help {
    font-size: 10px;
    left: 12px;
    right: 12px;
  }
  .graph-help span {
    max-width: 75%;
  }
}
@media (prefers-reduced-motion: reduce) {
  [data-node],
  .graph-lines path {
    transition: none;
  }
}
</style>

<style scoped>
.light-streams path {
  fill: none;
  stroke: #e4edff;
  stroke-width: 2.8;
  stroke-linecap: round;
  stroke-dasharray: 0.7 99.3;
  vector-effect: non-scaling-stroke;
  animation: graph-flow 4s linear infinite;
}
@keyframes graph-flow {
  to {
    stroke-dashoffset: -100;
  }
}
</style>
