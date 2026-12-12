import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {pinchCamera} from '../.vitepress/theme/features/graph/graph-gesture.ts';
import {getArticleIndex} from '../.vitepress/theme/article-index.ts';

const source = fs.readFileSync(
  new URL('../.vitepress/theme/features/graph/graph-drag.ts', import.meta.url),
  'utf8',
);
function load(text) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(text, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {exports},
  );
  return exports.createDragSimulation;
}
// Independent all-pairs broad phase is an oracle for the optimized grid.
const oracle = load(
  source.replace(
    /const cells = new Map[\s\S]*?for \(const j of nearby\) \{/,
    'for (let i = 0; i < nodes.length; i++) { for (let j = i + 1; j < nodes.length; j++) {',
  ),
);
const grid = load(source);
for (const count of [0, 1, 80, 240]) {
  const nodes = Array.from({length: count}, (_, i) => ({
    id: String(i),
    title: String(i),
    x: 40 + ((i * 73) % 880),
    y: 40 + ((i * 47) % 680),
    vx: 0,
    vy: 0,
  }));
  const a = structuredClone(nodes),
    b = structuredClone(nodes);
  const edges = nodes.slice(1).map((n, i) => ({from: String(i), to: n.id}));
  const first = grid(a, edges),
    second = oracle(b, edges);
  for (let frame = 0; frame < 60; frame++) {
    assert.equal(first.step(1 / 60, '0'), second.step(1 / 60, '0'));
    assert.deepEqual(a, b);
  }
}
const messages = [];
const self = {postMessage: (message) => messages.push(message)};
vm.runInNewContext(
  ts.transpileModule(
    fs.readFileSync(
      new URL(
        '../.vitepress/theme/features/code/workers/search.worker.ts',
        import.meta.url,
      ),
      'utf8',
    ),
    {compilerOptions: {target: ts.ScriptTarget.ES2022}},
  ).outputText,
  {self},
);
self.onmessage({data: {id: 1, input: {text: 'A.b a.b Axb', keyword: 'a.b'}}});
assert.deepEqual(JSON.parse(messages.pop().result), [
  [0, 3],
  [4, 7],
]);
self.onmessage({data: {id: 2, input: {text: 'x'.repeat(2000), keyword: 'x'}}});
assert.equal(JSON.parse(messages.pop().result).length, 500);
console.log(
  'PASS: grid matches all-pairs physics over 60 frames, pinned nodes, sparse/dense graphs and worker search bounds',
);

// Exercise the component animation with a filtered node set and fake SVG DOM.
const {parse} = await import('vue/compiler-sfc');
const graphSource = parse(
  fs.readFileSync(
    new URL(
      '../.vitepress/theme/features/graph/KnowledgeGraph.vue',
      import.meta.url,
    ),
    'utf8',
  ),
).descriptor.scriptSetup.content;
const watchers = [];
let mounted;
let physicsSteps = 0;
let scheduledFrames = 0;
const graph = {
  exports: {},
  requestAnimationFrame: () => ++scheduledFrames,
  cancelAnimationFrame() {},
  clearTimeout() {},
  require(name) {
    if (name === 'vue')
      return {
        ref: (value) => ({value}),
        reactive: (value) => value,
        markRaw: (value) => value,
        computed: (get) => ({
          get value() {
            return get();
          },
        }),
        watch: (...args) => watchers.push(args),
        onMounted: (fn) => {
          mounted = fn;
        },
        onUnmounted() {},
      };
    if (name === '../../graph.data.mts')
      return {
        data: {
          nodes: [
            {id: 'a', topic: 'one', x: 100, y: 100, vx: 0, vy: 0},
            {id: 'b', topic: 'two', x: 200, y: 200, vx: 0, vy: 0},
          ],
          edges: [],
        },
      };
    if (name === './graph-gesture') return {pinchCamera};
    if (name === './graph-drag')
      return {
        createDragSimulation: (...args) => {
          const simulation = grid(...args);
          return {
            step: (...input) => {
              physicsSteps++;
              return simulation.step(...input);
            },
          };
        },
      };
    if (name === '../reader/learning')
      return {useLearning: () => ({entry() {}})};
    if (name === '../../../shared/topics') return {topics: []};
    if (name === '../../article-index') return {getArticleIndex};
    if (name === '../../page-previews.data.mts') return {data: []};
    return {};
  },
};
vm.runInNewContext(
  ts.transpileModule(
    graphSource +
      `
exports.api = {nodes, category, animate, collectElements, paintPositions, svg, down, move, up, camera, offset, scale, paused, lightweight, requestFrame, moveTo, selected, hidden, adaptCadence, interval:()=>interval};
`,
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  graph,
);
const api = graph.exports.api;
api.category.value = 'one';
const writes = [];
const attrs = new Map();
const element = {
  style: {},
  dataset: {node: 'a'},
  getAttribute: (key) => attrs.get(key),
  setAttribute: (key, value) => {
    attrs.set(key, value);
    writes.push(value);
  },
};
api.svg.value = {
  querySelectorAll: (selector) => (selector === '[data-node]' ? [element] : []),
};
api.collectElements();
api.paintPositions();
assert.equal(
  writes.length,
  1,
  'unchanged positions do not write SVG attributes',
);
api.animate(1000);
api.animate(1034);
assert.notEqual(api.nodes[0].x, 100, 'visible nodes drift');
assert.equal(api.nodes[1].x, 200, 'filtered nodes do not drift');
const position = api.nodes[0].x;
api.animate(1050);
assert.equal(api.nodes[0].x, position, 'ambient frames are limited to 30 fps');
assert.ok(
  watchers.some(
    ([, callback, options]) =>
      callback === api.collectElements && options.flush === 'post',
  ),
);
console.log(
  'PASS: graph visibility, ambient cadence, unchanged SVG writes and collection scheduling',
);

// High-frequency pointer bursts must coalesce into one frame, with no SVG
// measurements after pointerdown and no graph traversal during background pan.
let matrixReads = 0;
const matrix = {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0};
Object.assign(api.svg.value, {
  getScreenCTM: () => {
    matrixReads++;
    return {inverse: () => matrix};
  },
  setPointerCapture() {},
  hasPointerCapture: () => false,
});
const cameraWrites = [];
api.camera.value = {setAttribute: (_, value) => cameraWrites.push(value)};
const event = (x, node) => ({
  button: 0,
  pointerId: 1,
  clientX: x,
  clientY: 0,
  target: {closest: () => (node ? {getAttribute: () => node} : null)},
});
api.down(event(0));
const before = writes.length;
for (let i = 1; i <= 100; i++) api.move(event(i));
assert.equal(
  cameraWrites.length,
  0,
  'pointer events only enqueue latest position',
);
api.animate(1100);
assert.equal(cameraWrites.length, 1, 'one camera update per display frame');
assert.equal(api.offset.x, 100, 'latest event wins');
assert.equal(writes.length, before, 'pan never rewrites node positions');
assert.equal(physicsSteps, 0, 'pan never runs graph physics');
assert.equal(matrixReads, 1, 'one coordinate measurement per gesture');
api.move(event(125));
api.up({...event(125), type: 'pointerup'});
assert.equal(
  api.offset.x,
  125,
  'release flushes last movement before the next frame',
);
api.paused.value = true;
api.down(event(0, 'a'));
const start = api.nodes[0].x;
const beforeNode = writes.length;
for (let i = 1; i <= 100; i++) api.move(event(i, 'a'));
assert.equal(api.nodes[0].x, start, 'node movement is coalesced too');
api.animate(1200);
assert.equal(
  api.nodes[0].x,
  start + 100,
  'paused graph still supports direct dragging',
);
assert.equal(writes.length, beforeNode + 1, 'one node paint per input frame');
api.move(event(120, 'a'));
api.up({...event(120, 'a'), type: 'pointerup'});
assert.equal(
  api.nodes[0].x,
  start + 120,
  'node release preserves pending input',
);
assert.equal(matrixReads, 2, 'node drag also reuses the gesture transform');
console.log(
  'PASS: pointer coalescing, camera-only pan, cached transforms, release flushing and paused node drag',
);

// Mobile retains desktop motion, drag physics and layout transitions.
api.lightweight.value = true;
api.paused.value = false;
api.animate(2000);
const mobilePhysics = physicsSteps;
api.down(event(0, 'a'));
const mobileStart = api.nodes[0].x;
api.move(event(25, 'a'));
api.animate(2034);
assert.equal(api.nodes[0].x, mobileStart + 25);
assert.ok(physicsSteps > mobilePhysics, 'mobile keeps connected drag physics');
const steps = physicsSteps;
api.move(event(30, 'a'));
api.animate(2040);
assert.equal(
  api.nodes[0].x,
  mobileStart + 30,
  'input stays responsive between physics frames',
);
assert.equal(physicsSteps, steps, 'mobile physics is capped at 30 fps');
api.up({...event(30, 'a'), type: 'pointerup'});
api.moveTo(new Map([['a', {x: 300, y: 400}]]));
assert.notEqual(
  api.nodes[0].x,
  300,
  'mobile preserves animated focus transitions',
);
api.animate(2100);
api.animate(2900);
assert.equal(api.nodes[0].x, 300);
assert.equal(api.nodes[0].y, 400);

// Two fingers zoom around their midpoint; only the camera is painted.
const touch = (x, id) => ({...event(x), pointerId: id, pointerType: 'touch'});
api.down(touch(100, 1));
api.down(touch(300, 2));
const beforePinch = writes.length,
  beforeCamera = cameraWrites.length;
api.move(touch(400, 2));
api.move(touch(500, 2));
assert.equal(cameraWrites.length, beforeCamera);
api.animate(3000);
assert.equal(api.scale.value, 2);
assert.equal(cameraWrites.length, beforeCamera + 1);
assert.equal(writes.length, beforePinch);
api.up({...touch(500, 2), type: 'pointerup'});
const pinchX = api.offset.x;
api.move(touch(132, 1));
api.animate(3020);
assert.equal(api.offset.x, pinchX + 32, 'remaining finger pans immediately');
api.up({...touch(132, 1), type: 'pointerup'});
assert.equal(api.selected.value, '', 'pinch must not select a node');
api.down(touch(0, 1));
api.move(touch(20, 1));
api.up({...touch(20, 1), type: 'pointerup'});
assert.equal(api.scale.value, 2, 'single-finger pan works after pinch');
api.hidden.value = true;
const hiddenPhysics = physicsSteps;
api.animate(4000);
assert.equal(physicsSteps, hiddenPhysics, 'hidden graphs run no physics');
const camera = pinchCamera(
  {center: {x: 200, y: 200}, distance: 100, scale: 1, offset: {x: 0, y: 0}},
  {x: 100, y: 200},
  {x: 300, y: 200},
);
assert.equal(camera.scale, 2);
assert.equal(camera.x, 300);
assert.equal(camera.y, 200);
assert.equal(
  pinchCamera(
    {center: {x: 0, y: 0}, distance: 1, scale: 1, offset: {x: 0, y: 0}},
    {x: 0, y: 0},
    {x: 100, y: 0},
  ).scale,
  3,
);
console.log(
  'PASS: mobile animation parity, capped physics, immediate input, focus tween, pinch zoom and hidden-page suspension',
);

api.hidden.value = false;
for (let i = 1; i <= 40; i++) api.adaptCadence(5000 + i * 40);
assert.ok(api.interval() > 34, 'slow frames reduce ambient frequency');
for (let i = 1; i <= 90; i++) api.adaptCadence(6600 + i * 16);
assert.ok(api.interval() < 34, 'fast frames recover the ambient frequency');
api.offset.x = 4000;
api.paintPositions();
assert.equal(element.style.display, 'none');
api.offset.x = 0;
api.offset.y = 0;
api.scale.value = 1;
api.paintPositions();
assert.equal(element.style.display, '');
