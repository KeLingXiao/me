import assert from 'node:assert/strict';
import {
  createTextIndex,
  findOffset,
} from '../.vitepress/theme/features/reader/search-index.ts';
let measurements = 0;
const visible = {
  closest: () => null,
  getClientRects: () => {
    measurements++;
    return [1];
  },
};
const hidden = {closest: () => null, getClientRects: () => []};
const excluded = {
  closest: () => ({}),
  getClientRects: () => {
    throw Error('excluded');
  },
};
let texts = [];
globalThis.NodeFilter = {SHOW_TEXT: 4};
globalThis.document = {
  createTreeWalker() {
    let index = -1;
    return {
      nextNode() {
        return ++index < texts.length;
      },
      get currentNode() {
        return texts[index];
      },
    };
  },
};
texts = Array.from({length: 600}, () => ({
  data: 'abc',
  parentElement: visible,
}));
texts.splice(
  2,
  0,
  {data: 'hidden', parentElement: hidden},
  {data: 'excluded', parentElement: excluded},
);
let yielded = false;
setTimeout(() => {
  yielded = true;
}, 0);
const result = await createTextIndex({});
assert.ok(yielded, 'long indexing yields to other tasks');
assert.equal(result.text, 'abc'.repeat(600));
assert.equal(result.nodes.length, 600);
assert.equal(measurements, 1, 'siblings share visibility measurement');
assert.equal(findOffset(result.nodes, 3), result.nodes[1]);
assert.equal(findOffset(result.nodes, 3, true), result.nodes[0]);
let current = true;
setTimeout(() => {
  current = false;
}, 0);
assert.equal(
  await createTextIndex({}, () => current),
  undefined,
  'stale partial index is discarded',
);
console.log(
  'PASS: incremental search indexing yields, caches visibility, preserves offsets and cancels stale work',
);
