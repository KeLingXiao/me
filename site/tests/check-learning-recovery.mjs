import assert from 'node:assert/strict';
import {createLearningStore} from '../.vitepress/theme/features/reader/learning.ts';
import {createLearningStorage} from '../.vitepress/theme/features/reader/learning-storage.ts';
import {emptyLearning} from '../.vitepress/theme/features/reader/learning-data.ts';

const record = (path, position = 10) => ({
  path,
  title: path,
  status: 'learning',
  progress: 20,
  position,
  visited: 1,
  heading: 'Heading',
});
const original = {
  ...emptyLearning(),
  entries: [record('/notes/old')],
  bookmarks: [{path: '/notes/old', title: 'Old'}],
};
const memory = new Map([['cs-learning-v1', JSON.stringify(original)]]);
const writes = [];
let readFailure = true;
const failedWrites = new Set();
const storage = createLearningStorage(() => ({
  getItem(key) {
    if (readFailure) throw new Error('temporarily blocked');
    return memory.get(key) ?? null;
  },
  setItem(key, value) {
    if (failedWrites.has(key)) throw new Error('quota');
    writes.push(key);
    memory.set(key, value);
  },
}));
const learning = createLearningStore(storage, () => true);
assert.equal(learning.loadStatus.value, 'unloaded');
assert.equal(learning.load(), false);
assert.equal(learning.loadStatus.value, 'failed');
learning.visit('/notes/new', 'New');
learning.toggleDone('/notes/new', 'New');
learning.toggleBookmark('/notes/new', 'New');
learning.update('/notes/old', 50, 90, 'New');
learning.review('new');
assert.equal(learning.importData(emptyLearning()), false);
assert.equal(writes.length, 0, 'all mutations protect unread storage');
assert.equal(memory.get('cs-learning-v1'), JSON.stringify(original));
assert.equal(learning.state.value.entries.length, 0);
readFailure = false;
assert.equal(learning.retryStorage(), true);
assert.equal(learning.loadStatus.value, 'loaded');
assert.equal(learning.entry('/notes/old').position, 10);
assert.equal(learning.bookmarked('/notes/old'), true);

const imported = {
  ...emptyLearning(),
  entries: [record('/notes/one', 111), record('/notes/two', 222)],
};
failedWrites.add('cs-reading-v1:/notes/one');
assert.equal(learning.importData(imported), false);
assert.equal(learning.storageAvailable.value, false);
assert.match(learning.storageMessage.value, /部分数据尚未保存/);
assert.equal(
  learning.entry('/notes/one').position,
  111,
  'import remains in memory',
);
learning.review('done');
assert.equal(
  learning.storageAvailable.value,
  false,
  'library success cannot mask a failed position',
);
learning.update('/notes/two', 30, 333, 'Updated');
assert.equal(
  learning.storageAvailable.value,
  false,
  'another position success cannot mask failure',
);
const beforeRetry = writes.length;
failedWrites.clear();
assert.equal(learning.retryStorage(), true);
assert.deepEqual(writes.slice(beforeRetry), ['cs-reading-v1:/notes/one']);
assert.equal(learning.storageMessage.value, '');
assert.equal(storage.load().data.entries[1].position, 333);

failedWrites.add('cs-learning-v1');
learning.toggleBookmark('/notes/two', 'Two');
assert.equal(learning.storageAvailable.value, false);
learning.update('/notes/one', 50, 444, 'Later');
assert.equal(learning.storageAvailable.value, false);
failedWrites.clear();
assert.equal(learning.retryStorage(), true);
assert.equal(storage.load().data.bookmarks[0].path, '/notes/two');
const snapshot = JSON.stringify(learning.state.value);
assert.throws(() => learning.importData({version: 99}));
assert.equal(JSON.stringify(learning.state.value), snapshot);
const ssr = createLearningStore(storage, () => false);
const beforeSSR = writes.length;
ssr.visit('/notes/ssr', 'SSR');
assert.equal(ssr.loadStatus.value, 'unloaded');
assert.equal(writes.length, beforeSSR);

// A late position read error must not trigger writes for earlier migrations.
const lateRead = createLearningStorage(() => ({
  getItem(key) {
    if (key === 'cs-learning-v1') return JSON.stringify(imported);
    if (key.endsWith('/two')) throw new Error('read failed');
    return null;
  },
  setItem() {
    assert.fail('must read the complete library before writing migrations');
  },
}));
assert.throws(() => lateRead.load(), /read failed/);
console.log(
  'PASS: failed loads protect storage, retry restores data, partial import failures remain visible and retry only pending records',
);
