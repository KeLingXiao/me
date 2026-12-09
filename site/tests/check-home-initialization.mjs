import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parse} from 'vue/compiler-sfc';
import ts from 'typescript';

const source = fs.readFileSync(
  new URL(
    '../.vitepress/theme/features/home/HomeKnowledgeNetwork.vue',
    import.meta.url,
  ),
  'utf8',
);
const {descriptor} = parse(source);
const mounted = [];
let positions;
const sandbox = {
  document: {activeElement: null},
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
  exports: {},
  matchMedia: () => ({matches: false, addEventListener() {}}),
  window: {addEventListener() {}},
  require(name) {
    if (name === 'vue') {
      return {
        ref: (value) => ({value}),
        onMounted: (callback) => mounted.push(callback),
        onUnmounted() {},
      };
    }
    if (name === 'vitepress') return {withBase: (url) => url};
    if (name.includes('home.data')) return {data: {articles: []}};
    if (name.includes('celestial-orbit')) {
      return {
        CelestialOrbit: class {
          paused = false;
          constructor(_canvas, _articles, callback) {
            positions = callback;
          }
        },
      };
    }
    throw new Error(`Unexpected import: ${name}`);
  },
};
const script = ts.transpileModule(
  descriptor.scriptSetup.content +
    '\nglobalThis.registerLink = register; globalThis.selectLabels = chooseLabels; globalThis.readLabels = () => visibleLabels;',
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
vm.runInNewContext(script, sandbox);
const link = {
  style: {},
  dataset: {},
  hasAttribute(name) {
    return name === 'data-positioned' && 'positioned' in this.dataset;
  },
};
sandbox.registerLink('/article', link);
mounted.forEach((callback) => callback());
const particle = {article: {url: '/article'}, caption: 'left'};
assert.equal(link.hasAttribute('data-positioned'), false);
positions([{particle, position: {x: NaN, y: 10}}]);
assert.equal(
  link.hasAttribute('data-positioned'),
  false,
  'invalid positions stay hidden',
);
positions([{particle, position: {x: 120, y: 80}}]);
assert.equal(link.style.transform, 'translate3d(110.0px,70.0px,0)');
assert.equal(
  link.hasAttribute('data-positioned'),
  true,
  'reveal only after positioning',
);
positions([{particle, position: {x: 140, y: 90}}]);
assert.equal(link.style.transform, 'translate3d(130.0px,80.0px,0)');
positions([{particle, position: {x: 140.04, y: 90.04}}]);
assert.equal(
  link.style.transform,
  'translate3d(130.0px,80.0px,0)',
  'subpixel noise must not rewrite transforms',
);
positions([{particle, position: {x: -1000, y: 90}}], 390, 350);
assert.equal(
  link.hasAttribute('data-positioned'),
  false,
  'offscreen labels cannot intercept input',
);
positions([{particle, position: {x: 140, y: 90}}], 390, 350);
assert.equal(
  link.hasAttribute('data-positioned'),
  true,
  'returning labels become reachable again',
);
const dense = Array.from({length: 61}, (_, index) => ({
  particle: {
    article: {url: `/dense/${index}`, title: `文章标题 ${index}`},
    caption: 'right',
  },
  position: {x: 150, y: 150},
}));
sandbox.selectLabels(dense, 390, 350);
assert.equal(
  sandbox.readLabels().size,
  1,
  'overlapping captions must collapse to one readable label',
);
const spread = dense.map((body, index) => ({
  ...body,
  position: {x: 10 + (index % 3) * 125, y: 20 + Math.floor(index / 3) * 40},
}));
sandbox.selectLabels(spread, 391, 350);
assert.ok(
  sandbox.readLabels().size <= 10,
  'mobile captions have a strict density budget',
);
const retained = [...sandbox.readLabels()];
sandbox.selectLabels([...dense].reverse(), 391, 350);
assert.deepEqual(
  [...sandbox.readLabels()],
  retained,
  'depth sorting must not invalidate the fixed caption layout',
);
sandbox.selectLabels(dense, 391, 350);
assert.deepEqual(
  [...sandbox.readLabels()],
  retained,
  'moving into a collision must not replace visible captions',
);
sandbox.selectLabels(spread, 391, 350);
assert.deepEqual(
  [...sandbox.readLabels()],
  retained,
  'stationary labels must remain stable',
);
const hiddenLink = {...link, dataset: {}, style: {}};
sandbox.registerLink('/never-shown', hiddenLink);
positions(
  [
    {
      particle: {article: {url: '/visible'}, caption: 'right'},
      position: {x: 150, y: 150},
    },
    {
      particle: {article: {url: '/never-shown'}, caption: 'right'},
      position: {x: 150, y: 150},
    },
  ],
  390,
  350,
);
assert.equal(
  hiddenLink.style.transform,
  undefined,
  'never-shown captions need no transform writes',
);
console.log(
  'PASS: first-frame readiness, invalid coordinates and subsequent star movement',
);
