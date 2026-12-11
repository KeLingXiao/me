import {articlePath} from './features/reader/learning-data.ts';

type Article = {url: string; topic?: string};
export function createArticleIndex<T extends Article>(articles: readonly T[]) {
  const byPath = new Map<string, T>();
  const byTopic = new Map<string, T[]>();
  for (const article of articles) {
    const key = articlePath(article.url);
    // Preserve Array.find's first-match behavior for canonical URL aliases.
    if (!byPath.has(key)) byPath.set(key, article);
    const topic = article.topic || '';
    const entries = byTopic.get(topic) || [];
    entries.push(article);
    byTopic.set(topic, entries);
  }
  return {byPath, byTopic, get: (url: string) => byPath.get(articlePath(url))};
}
// Data-loader arrays are immutable snapshots. HMR supplies new identities;
// weak keys release indexes when the previous snapshot is no longer used.
const articleIndexes = new WeakMap<object, unknown>();
export function getArticleIndex<T extends Article>(articles: readonly T[]) {
  let index = articleIndexes.get(articles) as
    ReturnType<typeof createArticleIndex<T>> | undefined;
  if (!index) {
    index = createArticleIndex(articles);
    articleIndexes.set(articles, index);
  }
  return index;
}
const pathIndexes = new WeakMap<object, unknown>();
export function getPathLookup<T>(entries: Readonly<Record<string, T>>) {
  let index = pathIndexes.get(entries) as Map<string, T> | undefined;
  if (!index) {
    index = new Map();
    for (const [url, value] of Object.entries(entries)) {
      const key = articlePath(url);
      if (!index.has(key)) index.set(key, value);
    }
    pathIndexes.set(entries, index);
  }
  return (url: string) => index!.get(articlePath(url));
}

type RelationEdge = {
  from: string;
  to: string;
  kind: 'reference' | 'prerequisite';
};
type RelationGroup<T> = {title: string; articles: T[]};
const relationIndexes = new WeakMap<object, WeakMap<object, unknown>>();
export function getRelationIndex<T extends {id: string}>(
  nodes: readonly T[],
  edges: readonly RelationEdge[],
) {
  let snapshots = relationIndexes.get(nodes);
  if (!snapshots) {
    snapshots = new WeakMap();
    relationIndexes.set(nodes, snapshots);
  }
  let index = snapshots.get(edges) as
    Map<string, RelationGroup<T>[]> | undefined;
  if (!index) {
    const lookup = new Map(
      nodes.map((node, rank) => [articlePath(node.id), {node, rank}]),
    );
    const buckets = new Map<string, Set<string>[]>();
    const add = (from: string, to: string, group: number) => {
      const groups =
        buckets.get(from) || Array.from({length: 4}, () => new Set<string>());
      groups[group].add(to);
      buckets.set(from, groups);
    };
    for (const edge of edges) {
      const from = articlePath(edge.from),
        to = articlePath(edge.to);
      if (!lookup.has(from) || !lookup.has(to)) continue;
      add(from, to, edge.kind === 'reference' ? 0 : 3);
      add(to, from, edge.kind === 'reference' ? 1 : 2);
    }
    const titles = [
      '文中引用',
      '哪些文章引用了本文',
      '路线建议先学',
      '路线建议接着学',
    ];
    index = new Map(
      [...buckets].map(([key, groups]) => [
        key,
        groups
          .map((ids, group) => ({
            title: titles[group],
            articles: [...ids]
              .map((id) => lookup.get(id)!)
              .sort((a, b) => a.rank - b.rank)
              .map(({node}) => node),
          }))
          .filter((group) => group.articles.length),
      ]),
    );
    snapshots.set(edges, index);
  }
  return {get: (url: string) => index!.get(articlePath(url)) || []};
}
