import {normalizePage} from '../../../shared/links.ts';
import {withoutBase} from '../../../shared/site-config.ts';

export type LearningEntry = {
  path: string;
  title: string;
  status: 'learning' | 'done';
  progress: number;
  position: number;
  visited: number;
  heading: string;
  anchor?: string;
  delta?: number;
};
export type LearningData = {
  version: 1;
  entries: LearningEntry[];
  bookmarks: {path: string; title: string}[];
  reviewed: string[];
};
export const emptyLearning = (): LearningData => ({
  version: 1,
  entries: [],
  bookmarks: [],
  reviewed: [],
});
export function articlePath(path: string) {
  return normalizePage(withoutBase(path).split(/[?#]/)[0]);
}
export function validPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    /^\/notes\//.test(articlePath(path)) &&
    !/[\\\u0000-\u001f]/.test(articlePath(path)) &&
    !articlePath(path).includes('..')
  );
}
export function readingAnchor(value: {anchor?: string; delta?: number}) {
  return typeof value.anchor === 'string' &&
    value.anchor &&
    value.anchor.length <= 512 &&
    typeof value.delta === 'number' &&
    Number.isFinite(value.delta) &&
    Math.abs(value.delta) < 1e7
    ? {anchor: value.anchor, delta: value.delta}
    : {};
}
export function parseLearning(value: unknown): LearningData {
  const data = value as LearningData;
  if (
    !data ||
    data.version !== 1 ||
    !Array.isArray(data.entries) ||
    !Array.isArray(data.bookmarks) ||
    !Array.isArray(data.reviewed)
  )
    throw new Error('请选择本站导出的学习数据文件。');
  const entries = data.entries
    .filter(
      (e) =>
        e &&
        validPath(e.path) &&
        typeof e.title === 'string' &&
        ['learning', 'done'].includes(e.status) &&
        [e.progress, e.position, e.visited].every(Number.isFinite),
    )
    .map((e) => ({
      path: articlePath(e.path),
      title: e.title.slice(0, 200),
      status: e.status,
      progress: Math.max(0, Math.min(100, e.progress)),
      position: Math.max(0, Math.min(1e7, e.position)),
      visited: Math.max(0, e.visited),
      ...readingAnchor(e),
      heading: typeof e.heading === 'string' ? e.heading.slice(0, 200) : '',
    }))
    .slice(0, 1000);
  const bookmarks = data.bookmarks
    .filter((e) => e && validPath(e.path) && typeof e.title === 'string')
    .map((e) => ({path: articlePath(e.path), title: e.title.slice(0, 200)}))
    .slice(0, 1000);
  return {
    version: 1,
    entries: [...new Map(entries.map((e) => [e.path, e])).values()],
    bookmarks: [...new Map(bookmarks.map((e) => [e.path, e])).values()],
    reviewed: [
      ...new Set(
        data.reviewed.filter((id) => typeof id === 'string').slice(0, 1000),
      ),
    ],
  };
}
