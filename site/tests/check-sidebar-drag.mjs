import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {parse} from 'vue/compiler-sfc';
let unmount,
  id = 0;
const frames = new Map(),
  widths = [],
  saved = [];
const context = {
  exports: {},
  requestAnimationFrame: (fn) => {
    frames.set(++id, fn);
    return id;
  },
  cancelAnimationFrame: (id) => frames.delete(id),
  clearTimeout() {},
  document: {
    documentElement: {
      style: {
        setProperty: (_, value) => widths.push(value),
        removeProperty() {},
      },
    },
    body: {classList: {add() {}, remove() {}}},
  },
  window: {removeEventListener() {}},
  localStorage: {setItem: (_, value) => saved.push(JSON.parse(value))},
  require(name) {
    if (name === 'vue')
      return {
        ref: (value) => ({value}),
        watch() {},
        onMounted() {},
        onUnmounted: (fn) => (unmount = fn),
      };
    if (name === 'vitepress') return {useRoute: () => ({path: '/'})};
    if (name === './learning')
      return {useLearning: () => ({state: {value: {}}})};
    throw new Error(name);
  },
};
const source = parse(
  fs.readFileSync(
    new URL(
      '../.vitepress/theme/features/reader/SidebarEnhancements.vue',
      import.meta.url,
    ),
    'utf8',
  ),
).descriptor.scriptSetup.content;
vm.runInNewContext(
  ts.transpileModule(
    source + '\nglobalThis.testApi={begin,move,stop,keyboard};',
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  context,
);
const {begin, move, stop, keyboard} = context.testApi;
begin({button: 0, preventDefault() {}});
for (let x = 270; x <= 300; x++) move({clientX: x});
assert.equal(frames.size, 1);
assert.equal(widths.length, 0);
[...frames.values()][0]();
assert.deepEqual(widths, ['300px']);
move({clientX: 300});
[...frames.values()][0]();
assert.equal(widths.length, 1, 'unchanged widths skip DOM writes');
move({clientX: 320});
stop();
assert.equal(saved.at(-1).width, 320, 'release flushes final pending width');
assert.equal(frames.size, 0);
keyboard({key: 'ArrowRight', preventDefault() {}});
assert.equal(saved.at(-1).width, 328);
begin({button: 0, preventDefault() {}});
move({clientX: 1000});
unmount();
assert.equal(saved.at(-1).width, 340);
assert.equal(frames.size, 0);
console.log(
  'PASS: sidebar frame coalescing, unchanged widths, release flush, bounds and cleanup',
);
