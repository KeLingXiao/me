import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {parse} from 'vue/compiler-sfc';

const file = new URL(
  '../.vitepress/theme/features/code/CodeBlockTools.vue',
  import.meta.url,
);
const {descriptor} = parse(fs.readFileSync(file, 'utf8'));
let mounted, beforeUnmount, navigate;
let clones = 0,
  restored = 0;
const elements = [];
function element(tag) {
  const listeners = new Map();
  const value = {
    tag,
    children: [],
    isConnected: true,
    append(child) {
      this.children.push(child);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute() {},
    classList: {
      add() {},
      toggle() {
        return false;
      },
    },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
    removeEventListener(name) {
      listeners.delete(name);
    },
    click() {
      listeners.get('click')?.();
    },
    remove() {
      this.isConnected = false;
    },
    focus(options) {
      assert.equal(options.preventScroll, true);
      restored++;
    },
  };
  elements.push(value);
  return value;
}
const code = {textContent: 'const value = 1;'};
const pre = {
  cloneNode(deep) {
    assert.equal(deep, true);
    return {clone: ++clones};
  },
};
const block = element('block');
block.querySelector = (name) =>
  name === 'pre' ? pre : name === 'code' ? code : undefined;
const sandbox = {
  exports: {},
  document: {
    createElement: element,
    querySelectorAll: (selector) =>
      selector === '.code-block-tools'
        ? elements.filter(
            (item) => item.className === 'code-block-tools' && item.isConnected,
          )
        : [block],
  },
  require(name) {
    if (name === 'vue')
      return {
        ref: (value) => ({value}),
        nextTick: () => Promise.resolve(),
        onMounted: (callback) => (mounted = callback),
        onBeforeUnmount: (callback) => (beforeUnmount = callback),
        watch: (_source, callback) => (navigate = callback),
      };
    if (name === 'vitepress') return {useRoute: () => ({path: '/first'})};
    throw new Error(name);
  },
};
vm.runInNewContext(
  ts.transpileModule(
    descriptor.scriptSetup.content +
      '\nexports.api = {dialog, content, close, releaseContent};',
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const api = sandbox.exports.api;
const dialog = {
  open: false,
  showModal() {
    this.open = true;
  },
  close() {
    this.open = false;
  },
};
const content = element('content');
api.dialog.value = dialog;
api.content.value = content;
await mounted();
const full = () =>
  elements.filter((item) => item.textContent === '全屏查看').at(-1);
full().click();
assert.equal(dialog.open, true);
assert.equal(content.children.length, 1);
api.close();
assert.equal(dialog.open, false);
assert.equal(
  content.children.length,
  0,
  'button/backdrop close releases the cloned subtree immediately',
);
assert.equal(restored, 1);
api.releaseContent();
assert.equal(
  restored,
  1,
  'the later native close event does not restore focus twice',
);

full().click();
assert.equal(content.children[0].clone, 2, 'reopening creates fresh content');
api.releaseContent();
assert.equal(
  content.children.length,
  1,
  'an old queued close event cannot erase a reopened dialog',
);
dialog.open = false;
api.releaseContent();
assert.equal(
  content.children.length,
  0,
  'native Escape close releases content',
);
assert.equal(restored, 2);
assert.match(
  descriptor.template.content,
  /@close="releaseContent"/,
  'native dialog close is wired to cleanup',
);

full().click();
full().isConnected = false;
navigate();
assert.equal(
  content.children.length,
  0,
  'route navigation releases the subtree synchronously',
);
assert.equal(restored, 2, 'detached route triggers must not receive focus');
await new Promise((resolve) => setImmediate(resolve));
full().click();
assert.equal(dialog.open, true);
beforeUnmount();
assert.equal(
  content.children.length,
  0,
  'unmount cleans content before template refs are cleared',
);
assert.equal(dialog.open, false);
const count = clones;
full().click();
assert.equal(clones, count, 'unmount removes code button listeners');
console.log(
  'PASS: fullscreen code cleanup on buttons, native close, navigation and unmount; focus and rapid reopening preserved',
);
