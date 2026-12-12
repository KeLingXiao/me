import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {parse} from 'vue/compiler-sfc';
import ts from 'typescript';
import * as editorWindow from '../.vitepress/theme/features/code/editor-window.ts';
import {createAssetCopier} from '../.vitepress/content/asset-copier.ts';
import {createGeneratedFiles} from '../.vitepress/content/generated-files.ts';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-lab-cache-'));
const source = path.join(directory, 'source.bin');
const target = path.join(directory, 'notes/output.bin');
const cache = path.join(directory, 'cache.json');
const copy = () => {
  const files = createGeneratedFiles(path.dirname(target));
  const copier = createAssetCopier(files, cache);
  copier.copy(source, target);
  copier.save();
  files.removeStale();
  return copier.stats;
};
try {
  fs.writeFileSync(source, 'initial');
  assert.equal(copy().copied, 1);
  assert.equal(copy().skipped, 1, 'unchanged resources skip binary reads');
  fs.writeFileSync(source, 'updated source');
  assert.equal(copy().copied, 1);
  assert.equal(fs.readFileSync(target, 'utf8'), 'updated source');
  fs.unlinkSync(target);
  assert.equal(copy().copied, 1, 'deleted outputs must be restored');
  fs.writeFileSync(target, 'corrupted output');
  assert.equal(copy().copied, 1, 'modified outputs invalidate the cache');
} finally {
  for (const file of [source, target, cache])
    if (fs.existsSync(file)) fs.unlinkSync(file);
  fs.rmdirSync(path.dirname(target));
  fs.rmdirSync(directory);
}
const file = new URL(
  '../.vitepress/theme/features/code/HighlightedEditor.vue',
  import.meta.url,
);
const {descriptor} = parse(fs.readFileSync(file, 'utf8'));
const props = {modelValue: 'first', language: 'javascript'};
let watch,
  mounted,
  unmounted,
  id = 0;
const timers = new Map();
const highlighted = [];
let intersection;
const sandbox = {
  exports: {},
  AbortController,
  IntersectionObserver: class {
    constructor(callback) {
      intersection = callback;
    }
    observe() {}
    disconnect() {}
  },
  defineProps: () => props,
  defineEmits: () => () => {},
  setTimeout: (fn) => {
    timers.set(++id, fn);
    return id;
  },
  clearTimeout: (id) => timers.delete(id),
  require(name) {
    if (name === './editor-window') return editorWindow;
    if (name === 'vue')
      return {
        nextTick: () => Promise.resolve(),
        ref: (value) => ({value}),
        computed: (fn) => ({
          get value() {
            return fn();
          },
        }),
        watch: (_source, fn, options) => {
          if (options?.flush === 'sync') watch = fn;
        },
        onMounted: (fn) => (mounted = fn),
        onUnmounted: (fn) => (unmounted = fn),
      };
    if (name === './worker-tasks')
      return {
        highlightCode: async ({code}) => {
          highlighted.push(code + '\n');
          return code;
        },
      };
    throw new Error(name);
  },
};
vm.runInNewContext(
  ts.transpileModule(descriptor.scriptSetup.content, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  sandbox,
);
await mounted();
assert.equal(
  highlighted.length,
  0,
  'offscreen editors do not initialize highlighters',
);
intersection([{isIntersecting: true}]);
await new Promise((resolve) => setImmediate(resolve));
for (const value of ['a', 'ab', 'abc']) {
  props.modelValue = value;
  watch();
}
assert.equal(
  highlighted.length,
  1,
  'typing must not synchronously re-highlight',
);
assert.equal(timers.size, 1, 'typing bursts coalesce');
await [...timers.values()][0]();
timers.clear();
assert.equal(highlighted.at(-1), 'abc\n');
props.modelValue = 'cancelled';
watch();
unmounted();
assert.equal(timers.size, 0, 'unmount cancels pending work');
console.log(
  'PASS: binary cache hits/invalidation and editor highlight debounce/cleanup',
);

const {codeToHtml} = await import('shiki');
const longCode = Array.from(
  {length: 10000},
  (_, i) => `const value${i} = ${i};`,
).join('\n');
const rendered = await codeToHtml(longCode, {
  lang: 'typescript',
  theme: 'github-dark',
});
const split = editorWindow.splitHighlightedLines(rendered);
assert.equal(split.lines.length, 10000);
for (const top of [0, 24000, 239688]) {
  const visible = editorWindow.editorWindow(10000, top, 340);
  assert.ok(visible.numbers.length <= 32);
  assert.equal(visible.offset, visible.start * 24);
  assert.ok(visible.start <= Math.floor(top / 24));
  assert.ok(visible.end >= Math.min(10000, Math.ceil((top + 340 - 12) / 24)));
}
assert.equal(editorWindow.splitHighlightedLines('plain text'), undefined);
