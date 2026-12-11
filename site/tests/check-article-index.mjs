import assert from 'node:assert/strict';
import {
  getArticleIndex,
  getPathLookup,
  getRelationIndex,
} from '../.vitepress/theme/article-index.ts';
const articles = [
  {url: '/notes/文章', topic: 'frontend', title: 'First'},
  {url: '/notes/other.html', topic: 'backend', title: 'Other'},
  {url: '/notes/%E6%96%87%E7%AB%A0.html', topic: 'frontend', title: 'Alias'},
];
let scans = 0;
const counted = new Proxy(articles, {
  get(target, key, receiver) {
    if (key === Symbol.iterator) scans++;
    return Reflect.get(target, key, receiver);
  },
});
const index = getArticleIndex(counted);
for (let i = 0; i < 100; i++) {
  assert.equal(getArticleIndex(counted), index);
  assert.equal(
    index.get('/me/notes/%E6%96%87%E7%AB%A0.html?code=x#heading'),
    articles[0],
  );
}
assert.equal(scans, 1, 'one scan per data snapshot');
assert.equal(index.get('/notes/missing'), undefined);
assert.deepEqual(index.byTopic.get('frontend'), [articles[0], articles[2]]);
assert.notEqual(
  getArticleIndex([...articles]),
  index,
  'HMR replacements get fresh indexes',
);
assert.equal(
  getArticleIndex([{url: articles[0].url, title: 'Changed'}]).get(
    articles[0].url,
  ).title,
  'Changed',
);
const payloads = {
  '/notes/文章.html': '/data/first.json',
  '/notes/%E6%96%87%E7%AB%A0': '/data/alias.json',
};
assert.equal(
  getPathLookup(payloads)('/me/notes/文章#intro'),
  '/data/first.json',
);
assert.equal(getPathLookup(payloads)('/notes/missing'), undefined);
assert.equal(
  getPathLookup({...payloads, '/notes/文章.html': '/data/new.json'})(
    '/notes/文章',
  ),
  '/data/new.json',
);
const nodes = ['c', 'b', 'a'].map((id) => ({id: '/notes/' + id}));
const edges = [
  {from: '/notes/a', to: '/notes/b', kind: 'reference'},
  {from: '/notes/a', to: '/notes/c', kind: 'reference'},
  {from: '/notes/a', to: '/notes/b', kind: 'reference'},
  {from: '/notes/c', to: '/notes/a', kind: 'reference'},
  {from: '/notes/b', to: '/notes/a', kind: 'prerequisite'},
  {from: '/notes/a', to: '/notes/c', kind: 'prerequisite'},
  {from: '/notes/a', to: '/notes/missing', kind: 'reference'},
];
const titles = [
  '文中引用',
  '哪些文章引用了本文',
  '路线建议先学',
  '路线建议接着学',
];
const relations = getRelationIndex(nodes, edges);
for (const current of nodes) {
  const oracle = [
    edges
      .filter((edge) => edge.from === current.id && edge.kind === 'reference')
      .map((edge) => edge.to),
    edges
      .filter((edge) => edge.to === current.id && edge.kind === 'reference')
      .map((edge) => edge.from),
    edges
      .filter((edge) => edge.to === current.id && edge.kind === 'prerequisite')
      .map((edge) => edge.from),
    edges
      .filter(
        (edge) => edge.from === current.id && edge.kind === 'prerequisite',
      )
      .map((edge) => edge.to),
  ]
    .map((ids, group) => ({
      title: titles[group],
      articles: nodes.filter((node) => ids.includes(node.id)),
    }))
    .filter((group) => group.articles.length);
  assert.deepEqual(relations.get('/me' + current.id + '.html#intro'), oracle);
  assert.equal(
    getRelationIndex(nodes, edges).get(current.id),
    relations.get(current.id),
    'relation groups are reused',
  );
}
assert.deepEqual(relations.get('/notes/missing'), []);
assert.deepEqual(
  getRelationIndex(nodes, []).get('/notes/a'),
  [],
  'new edge snapshot invalidates old relations',
);
assert.deepEqual(getRelationIndex([], edges).get('/notes/a'), []);
console.log(
  'PASS: single-pass article indexes, URL aliases, topic order, snapshot invalidation and relation parity with scan-based oracle',
);
