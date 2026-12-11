import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseLearning,
  articlePath,
  loadLearning,
  useLearning,
} from '../.vitepress/theme/features/reader/learning.ts';
import {roadmaps} from '../.vitepress/theme/roadmaps.ts';
import {topics, topicFor} from '../.vitepress/shared/topics.ts';

const root = path.resolve(import.meta.dirname, '../..');
const memory = new Map();
const writes = [];
globalThis.window = {};
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    writes.push(key);
    memory.set(key, value);
  },
};
const source = '/notes/计算机基础/计算机网络/HTTP';
memory.set(
  'interview-reader-v1',
  JSON.stringify({
    bookmarks: [{path: '/me' + encodeURI(source) + '.html', title: 'HTTP'}],
  }),
);
// Migrate deployed /me/ bookmarks while retaining one canonical article identity.
loadLearning();
const learning = useLearning();
assert.equal(articlePath('/me' + encodeURI(source) + '.html#历史发展'), source);
assert.equal(learning.bookmarked(source), true);
learning.visit('/me' + encodeURI(source) + '.html', 'HTTP');
learning.update(source, 42, 1800, '历史发展');
assert.ok(writes.at(-1).startsWith('cs-reading-v1:'));
const writeCount = writes.length;
learning.update(source, 42, 1800, '历史发展');
assert.equal(
  writes.length,
  writeCount,
  'identical positions must not write storage',
);
learning.update(source, 43, 1900, '历史发展');
assert.equal(
  writes.at(-1),
  'cs-reading-v1:' + source,
  'scroll updates must not serialize the whole learning library',
);
learning.update(source, 42, 1800, '历史发展');
learning.toggleDone(source, 'HTTP');
assert.equal(learning.entry(source).status, 'done');
learning.visit(source + '.html', 'HTTP');
assert.equal(learning.entry(source).status, 'done');
assert.equal(learning.entry(source).position, 1800);
assert.equal(learning.state.value.entries.length, 1);
learning.review('http');
learning.review('http');
assert.equal(learning.state.value.reviewed.length, 1);
const backup = JSON.stringify(learning.state.value);
learning.importData(JSON.parse(backup));
assert.equal(learning.entry(source).heading, '历史发展');
assert.throws(() => learning.importData({version: 2, entries: []}));
assert.equal(
  JSON.stringify(learning.state.value),
  backup,
  'invalid import must not erase records',
);
assert.equal(
  parseLearning({
    version: 1,
    entries: [],
    bookmarks: [
      {path: '//evil.test', title: 'bad'},
      {path: 'javascript:alert(1)', title: 'bad'},
      {path: '/notes/%2e%2e/bad', title: 'bad'},
    ],
    reviewed: [],
  }).bookmarks.length,
  0,
);
assert.equal(learning.bookmarked('/me' + source + '.html'), true);
for (const roadmap of roadmaps) {
  for (const stage of roadmap.stages) {
    assert.ok(stage.sources.length > 0);
    for (const source of stage.sources) {
      assert.ok(
        fs.existsSync(path.join(root, source + '.md')),
        `missing roadmap article: ${source}`,
      );
      assert.ok(topicFor('/notes/' + source));
    }
  }
}
for (const topic of topics)
  assert.ok(fs.existsSync(path.join(root, 'site/topics', topic.id + '.md')));
console.log(
  'PASS: 旧收藏迁移、阅读位置与掌握状态、数据往返与无效导入保护；所有学习路线与分类入口对应真实文章',
);

learning.toggleBookmark(source, 'HTTP');
assert.equal(learning.bookmarked(source), false);
learning.toggleBookmark(source, 'HTTP');
assert.equal(learning.bookmarked(source), true);
learning.importData({version: 1, entries: [], bookmarks: [], reviewed: []});
assert.equal(
  learning.entry(source),
  undefined,
  'import invalidates article index',
);
assert.equal(
  learning.bookmarked(source),
  false,
  'import invalidates bookmark index',
);
learning.visit(source, 'HTTP');
assert.equal(
  learning.entry(source).title,
  'HTTP',
  'new visits update the index',
);
