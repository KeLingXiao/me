import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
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
exports.api = {nodes, category, animate, collectElements, paintPositions, svg, down, move, up, camera, offset, scale, paused, lightweight, requestFrame, moveTo};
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

// Mobile has no idle animation or drag physics, but preserves direct movement,
// release positions and explicit focus/reset layouts.
api.lightweight.value = true;
watchers.find(([source]) => source === api.lightweight)[1]();
api.paused.value = false;
api.animate(2000);
const idleFrames = scheduledFrames;
api.requestFrame();
assert.equal(
  scheduledFrames,
  idleFrames,
  'mobile idle never schedules a frame',
);
const mobilePhysics = physicsSteps;
api.down(event(0, 'a'));
const mobileStart = api.nodes[0].x;
api.move(event(25, 'a'));
api.animate(2034);
assert.equal(api.nodes[0].x, mobileStart + 25);
assert.equal(
  physicsSteps,
  mobilePhysics,
  'mobile node drag skips whole-graph physics',
);
api.up({...event(25, 'a'), type: 'pointerup'});
const releaseFrames = scheduledFrames;
api.requestFrame();
assert.equal(
  scheduledFrames,
  releaseFrames,
  'mobile release starts no settling or ambient loop',
);
api.moveTo(new Map([['a', {x: 300, y: 400}]]));
assert.equal(api.nodes[0].x, 300);
assert.equal(api.nodes[0].y, 400);
assert.equal(
  scheduledFrames,
  releaseFrames,
  'mobile focus layout commits without a tween loop',
);
api.lightweight.value = false;
watchers.find(([source]) => source === api.lightweight)[1]();
assert.ok(
  scheduledFrames > releaseFrames,
  'desktop ambient animation resumes after device change',
);
console.log(
  'PASS: mobile idle/release has no animation loop, physics-free node drag and immediate layouts; desktop motion resumes',
);
