import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {parse} from 'vue/compiler-sfc';
import {readableDiagramLayout} from '../.vitepress/theme/features/diagrams/diagram-sizing.ts';

const containers = new Set();
const drawings = [];
let release;
const firstDrawing = new Promise((resolve) => (release = resolve));
const engine = {
  initialize() {},
  async render(id, source, container) {
    assert.ok(containers.has(container), 'text measurement needs a live DOM');
    assert.equal(container.style.visibility, 'hidden');
    assert.equal(container.style.position, 'fixed');
    assert.equal(container.attributes['aria-hidden'], 'true');
    drawings.push({id, source, container});
    if (source === 'first') await firstDrawing;
    if (source === 'invalid') throw new Error('Invalid diagram');
    return {svg: `<svg id="${id}"></svg>`};
  },
};
const sandbox = {
  exports: {},
  require(name) {
    assert.equal(name, 'mermaid');
    return {default: engine};
  },
  document: {
    createElement() {
      return {
        style: {},
        attributes: {},
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        remove() {
          containers.delete(this);
        },
      };
    },
    body: {
      append(container) {
        containers.add(container);
      },
    },
  },
};
const source = fs.readFileSync(
  new URL('../.vitepress/theme/features/diagrams/mermaid.ts', import.meta.url),
  'utf8',
);
vm.runInNewContext(
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  sandbox,
);
const {renderMermaid} = sandbox.exports;
const render = (source) => renderMermaid(source, true, 'modern', {});
const first = render('first');
const second = render('second');
await new Promise(setImmediate);
assert.equal(drawings.length, 1, 'renders must remain serialized');
assert.equal(containers.size, 1);
release();
await Promise.all([first, second]);
assert.equal(containers.size, 0, 'successful renders remove temporary DOM');
assert.notEqual(drawings[0].id, drawings[1].id);
await assert.rejects(render('invalid'), /Invalid diagram/);
assert.equal(containers.size, 0, 'failed renders remove temporary DOM');
assert.ok((await render('recovered')).svg);
assert.equal(containers.size, 0);
// Superseded queued work must never enter Mermaid, while another consumer
// of the same source must still receive a valid render.
let current = true;
const stale = renderMermaid('superseded', true, 'modern', {}, () => current);
current = false;
await assert.rejects(stale, /superseded/);
assert.ok(!drawings.some((drawing) => drawing.source === 'superseded'));
const discarded = renderMermaid('shared', true, 'modern', {}, () => false);
const needed = renderMermaid('shared', true, 'modern', {}, () => true);
await Promise.all([discarded, needed]);
assert.equal(
  drawings.filter((drawing) => drawing.source === 'shared').length,
  1,
);
assert.ok(
  (await render('superseded')).svg,
  'cancelled cache entries allow retry',
);
const {descriptor} = parse(
  fs.readFileSync(
    new URL(
      '../.vitepress/theme/features/diagrams/MermaidDiagram.vue',
      import.meta.url,
    ),
    'utf8',
  ),
);
let mounted, unmounted, onResize, observed, disconnected;
const component = {
  exports: {},
  defineProps: () => ({source: 'flowchart LR\nA --> B'}),
  require(name) {
    if (name === 'vue')
      return {
        ref: (value) => ({value}),
        computed: (get) => ({
          get value() {
            return get();
          },
        }),
        watch() {},
        nextTick: () => Promise.resolve(),
        onMounted: (callback) => (mounted = callback),
        onBeforeUnmount: (callback) => (unmounted = callback),
      };
    if (name === 'vitepress') return {useData: () => ({isDark: {value: true}})};
    if (name === './mermaid') return {};
    if (name === './diagram-player') return {emptyPlayback: () => ({})};
    if (name === './diagram-sizing') return {readableDiagramLayout};
    throw new Error(name);
  },
  IntersectionObserver: class {
    observe() {}
    disconnect() {}
  },
  ResizeObserver: class {
    constructor(callback) {
      onResize = callback;
    }
    observe(target) {
      observed = target;
    }
    disconnect() {
      disconnected = true;
    }
  },
  document: {addEventListener() {}, removeEventListener() {}},
};
vm.runInNewContext(
  ts.transpileModule(
    descriptor.scriptSetup.content +
      '\nexport {root, canvas, viewport, graphFrame, naturalSize, scale, canvasHeight, contentWidth, contentHeight, fit, zoom};',
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  component,
);
const diagram = component.exports;
let available = 620,
  measurements = 0;
const area = {
  get clientWidth() {
    measurements++;
    return available;
  },
  clientHeight: 300,
  getBoundingClientRect: () => ({left: 0, top: 0}),
};
diagram.root.value = {};
diagram.canvas.value = {};
diagram.viewport.value = area;
diagram.graphFrame.value = {
  getBoundingClientRect: () => ({left: 0, top: 0, width: 1000}),
};
diagram.naturalSize.value = {width: 1000, height: 500, smallestText: 14};
mounted();
assert.equal(observed, diagram.canvas.value, 'observe the stable outer canvas');
const resize = (width, height) => onResize([{contentRect: {width, height}}]);
resize(620.667, 300);
const firstMeasurements = measurements;
available = 610;
resize(620.667, 400);
resize(620.667, 390);
assert.equal(
  measurements,
  firstMeasurements,
  'scrollbar and height changes must not refit',
);
assert.equal(diagram.contentWidth.value, Math.ceil(1000 * diagram.scale.value));
assert.equal(
  diagram.contentHeight.value,
  Math.ceil(500 * diagram.scale.value + 96),
);
available = 812;
resize(822.667, 400);
assert.ok(
  measurements > firstMeasurements,
  'external width changes must still refit',
);
diagram.zoom(1);
resize(1000, 600);
assert.equal(diagram.scale.value, 1, 'resizing must preserve manual zoom');
unmounted();
assert.equal(disconnected, true);
console.log(
  'PASS: invisible rendering, cleanup/error recovery, scrollbar resize boundaries and manual zoom preservation',
);

const {createPathSampler} =
  await import('../.vitepress/theme/features/diagrams/path-sampler.ts');
let pathMeasurements = 0;
const sample = createPathSampler(
  {
    getPointAtLength(length) {
      pathMeasurements++;
      return {x: length, y: length * 2};
    },
  },
  300,
);
assert.equal(pathMeasurements, 0, 'inactive paths are not sampled');
assert.deepEqual(sample(0.25), {x: 75, y: 150});
const sampled = pathMeasurements;
for (let i = 0; i <= 1000; i++) sample(i / 1000);
assert.equal(pathMeasurements, sampled, 'animation frames reuse path samples');
assert.deepEqual(sample(1), {x: 300, y: 600});
