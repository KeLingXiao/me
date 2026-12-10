import assert from 'node:assert/strict';
import {createLearningStorage} from '../.vitepress/theme/features/reader/learning-storage.ts';
import {emptyLearning} from '../.vitepress/theme/features/reader/learning-data.ts';

const memory = new Map(),
  writes = [];
let denied = false,
  accesses = 0;
const create = () =>
  createLearningStorage(() => {
    accesses++;
    if (denied) throw new Error('Storage denied');
    return {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => {
        writes.push(key);
        memory.set(key, value);
      },
    };
  });
const storage = create();
assert.equal(accesses, 0, 'construction is safe without a browser');
memory.set(
  'interview-reader-v1',
  JSON.stringify({bookmarks: [{path: '/me/notes/one.html', title: 'One'}]}),
);
assert.deepEqual(storage.load().data.bookmarks, [
  {path: '/notes/one', title: 'One'},
]);
const entry = {
  path: '/notes/one',
  title: 'One',
  status: 'learning',
  progress: 45,
  position: 123,
  visited: 1,
  heading: 'Part',
};
const data = {
  ...emptyLearning(),
  entries: [entry, {...entry, path: '/notes/two'}],
};
storage.save(data);
storage.saveReading(entry);
const count = writes.length;
storage.save(data);
storage.saveReading(entry);
assert.equal(writes.length, count, 'unchanged data avoids storage writes');
assert.equal(JSON.parse(memory.get('cs-learning-v1')).entries[0].position, 0);
assert.equal(create().load().data.entries[0].position, 123);
const changed = {...data, reviewed: ['one']};
denied = true;
assert.throws(() => storage.save(changed), /denied/);
assert.throws(() => storage.load(), /denied/);
denied = false;
storage.save(changed);
assert.deepEqual(
  create().load().data.reviewed,
  ['one'],
  'failed writes can be retried',
);
memory.set('cs-reading-v1:/notes/one', 'invalid');
memory.set(
  'cs-reading-v1:/notes/two',
  JSON.stringify({progress: 150, position: -1, heading: 'x'.repeat(250)}),
);
const restored = create().load().data;
assert.equal(restored.entries.length, 2);
assert.equal(restored.entries[1].progress, 100);
assert.equal(restored.entries[1].position, 0);
assert.equal(restored.entries[1].heading.length, 200);
memory.delete('cs-reading-v1:/notes/one');
const readOnly = createLearningStorage(() => ({
  getItem: (key) => memory.get(key) ?? null,
  setItem: () => {
    throw new Error('Quota exceeded');
  },
}));
const partial = readOnly.load();
assert.equal(
  partial.data.entries.length,
  2,
  'failed position migration must retain the library',
);
assert.equal(partial.available, false);
memory.set('cs-learning-v1', '{');
assert.throws(() => create().load(), SyntaxError);
console.log(
  'PASS: framework-free storage, legacy migration, position restoration, no-op writes and failure retries',
);
