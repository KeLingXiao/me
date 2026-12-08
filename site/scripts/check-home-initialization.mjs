import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parse} from 'vue/compiler-sfc';
import ts from 'typescript';

const source = fs.readFileSync(
  new URL(
    '../.vitepress/theme/components/HomeKnowledgeNetwork.vue',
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
  descriptor.scriptSetup.content + '\nglobalThis.registerLink = register;',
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
console.log(
  'PASS: first-frame readiness, invalid coordinates and subsequent star movement',
);
