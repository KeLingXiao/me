import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {parse} from 'vue/compiler-sfc';
import {ref, computed, watch, nextTick} from 'vue';
let mounted,
  unmounted,
  id = 0;
const timers = new Map(),
  events = new Map(),
  writes = [];
const route = ref('/first');
const props = {code: 'initial', input: '{}', title: 'lab'};
const context = {
  exports: {},
  defineProps: () => props,
  withDefaults: (value) => value,
  defineExpose() {},
  setTimeout: (fn) => {
    timers.set(++id, () => {
      timers.clear();
      fn();
    });
    return id;
  },
  clearTimeout: (id) => timers.delete(id),
  document: {
    hidden: false,
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: (name) => events.delete(name),
  },
  window: {
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: (name) => events.delete(name),
  },
  localStorage: {
    getItem: () => null,
    setItem: (key, value) => writes.push({key, value: JSON.parse(value)}),
  },
  require(name) {
    if (name === 'vue')
      return {
        ref,
        computed,
        watch,
        onMounted: (fn) => (mounted = fn),
        onUnmounted: (fn) => (unmounted = fn),
      };
    if (name === 'vitepress')
      return {
        useRoute: () => ({
          get path() {
            return route.value;
          },
        }),
      };
    if (name === './execution')
      return {
        createExecutor: () => ({
          cancel() {},
          execute: async () => ({phase: 'completed', logs: []}),
        }),
      };
    return {};
  },
};
const source = parse(
  fs.readFileSync(
    new URL(
      '../.vitepress/theme/features/code/CodeRunner.vue',
      import.meta.url,
    ),
    'utf8',
  ),
).descriptor.scriptSetup.content;
vm.runInNewContext(
  ts.transpileModule(source + '\nglobalThis.testApi={drafts,input,testAll};', {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  context,
);
mounted();
const {drafts, input, testAll} = context.testApi;
for (let i = 0; i < 20; i++) drafts.value.javascript = 'edit' + i;
assert.equal(writes.length, 0, 'typing never writes synchronously');
assert.equal(timers.size, 1, 'typing coalesces writes');
[...timers.values()][0]();
[...timers.values()].at(-1)();
assert.equal(writes.length, 1);
assert.equal(writes[0].value.drafts.javascript, 'edit19');
input.value = 'new input';
context.document.hidden = true;
events.get('visibilitychange')();
assert.equal(writes.length, 2);
assert.equal(timers.size, 0);
events.get('pagehide')();
assert.equal(writes.length, 2, 'unchanged drafts are not saved twice');
drafts.value.javascript = 'route edit';
route.value = '/second';
assert.equal(writes.at(-1).key, 'code-draft-v1:/first:lab');
drafts.value.javascript = 'before tests';
await testAll();
await nextTick();
assert.equal(writes.at(-1).value.drafts.javascript, 'before tests');
drafts.value.javascript = 'unmount edit';
unmounted();
assert.equal(writes.at(-1).value.drafts.javascript, 'unmount edit');
assert.equal(timers.size, 0);
assert.equal(events.size, 0);
console.log(
  'PASS: draft debounce, latest contents, background/route/unmount flush and test preservation',
);
