import {computed, ref} from 'vue';
import {normalizePage} from '../../../shared/links.ts';

export type LearningEntry = {
  path: string;
  title: string;
  status: 'learning' | 'done';
  progress: number;
  position: number;
  visited: number;
  heading: string;
};
export type LearningData = {
  version: 1;
  entries: LearningEntry[];
  bookmarks: {path: string; title: string}[];
  reviewed: string[];
};
const empty = (): LearningData => ({
  version: 1,
  entries: [],
  bookmarks: [],
  reviewed: [],
});
const state = ref<LearningData>(empty());
const storageAvailable = ref(true);
const key = 'cs-learning-v1';
let loaded = false;
export function articlePath(path: string) {
  return normalizePage(path.replace(/^\/me\//, '/').split(/[?#]/)[0]);
}
function validPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    /^\/notes\//.test(articlePath(path)) &&
    !/[\\\u0000-\u001f]/.test(articlePath(path)) &&
    !articlePath(path).includes('..')
  );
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
const readingKey = (path: string) => 'cs-reading-v1:' + path;
let lastSaved = '';
function saveReading(entry: LearningEntry) {
  try {
    const value = JSON.stringify({
      progress: entry.progress,
      position: entry.position,
      heading: entry.heading,
    });
    if (localStorage.getItem(readingKey(entry.path)) !== value)
      localStorage.setItem(readingKey(entry.path), value);
    storageAvailable.value = true;
  } catch {
    storageAvailable.value = false;
  }
}
function persist() {
  try {
    const value = JSON.stringify({
      ...state.value,
      entries: state.value.entries.map((entry) => ({
        ...entry,
        progress: 0,
        position: 0,
        heading: '',
      })),
    });
    if (lastSaved !== value) {
      localStorage.setItem(key, value);
      lastSaved = value;
    }
    storageAvailable.value = true;
  } catch {
    storageAvailable.value = false;
  }
}
export function loadLearning() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const current = localStorage.getItem(key);
    if (current) {
      const parsed = parseLearning(JSON.parse(current));
      for (const entry of parsed.entries) {
        try {
          const position = JSON.parse(
            localStorage.getItem(readingKey(entry.path)) || 'null',
          );
          if (
            position &&
            [position.progress, position.position].every(Number.isFinite)
          ) {
            entry.progress = Math.max(0, Math.min(100, position.progress));
            entry.position = Math.max(0, Math.min(1e7, position.position));
            entry.heading =
              typeof position.heading === 'string'
                ? position.heading.slice(0, 200)
                : '';
          } else saveReading(entry);
        } catch {}
      }
      state.value = parsed;
    } else {
      const legacy = JSON.parse(
        localStorage.getItem('interview-reader-v1') || '{}',
      );
      state.value.bookmarks = parseLearning({
        ...empty(),
        bookmarks: legacy.bookmarks || [],
      }).bookmarks;
    }
  } catch {
    storageAvailable.value = false;
  }
}
export function useLearning() {
  const entry = (path: string) =>
    state.value.entries.find((e) => e.path === articlePath(path));
  const bookmarked = (path: string) =>
    state.value.bookmarks.some((e) => e.path === articlePath(path));
  function visit(path: string, title: string) {
    path = articlePath(path);
    if (!validPath(path)) return;
    const current = entry(path);
    if (current) {
      current.visited = Date.now();
      current.title = title;
    } else
      state.value.entries.unshift({
        path,
        title,
        status: 'learning',
        progress: 0,
        position: 0,
        visited: Date.now(),
        heading: '',
      });
    state.value.entries = state.value.entries.slice(0, 1000);
    persist();
  }
  function update(
    path: string,
    progress: number,
    position: number,
    heading: string,
  ) {
    const current = entry(path);
    if (!current) return;
    if (
      current.progress === progress &&
      current.position === position &&
      current.heading === heading
    )
      return;
    Object.assign(current, {progress, position, heading});
    saveReading(current);
  }
  function toggleDone(path: string, title: string) {
    if (!entry(path)) visit(path, title);
    const current = entry(path)!;
    current.status = current.status === 'done' ? 'learning' : 'done';
    persist();
  }
  function toggleBookmark(path: string, title: string) {
    path = articlePath(path);
    if (bookmarked(path))
      state.value.bookmarks = state.value.bookmarks.filter(
        (e) => e.path !== path,
      );
    else if (validPath(path)) state.value.bookmarks.push({path, title});
    persist();
  }
  function review(id: string) {
    if (!state.value.reviewed.includes(id)) state.value.reviewed.push(id);
    persist();
  }
  function importData(value: unknown) {
    state.value = parseLearning(value);
    state.value.entries.forEach(saveReading);
    persist();
  }
  return {
    state,
    storageAvailable,
    entry,
    bookmarked,
    visit,
    update,
    toggleDone,
    toggleBookmark,
    review,
    importData,
    recent: computed(() =>
      [...state.value.entries].sort((a, b) => b.visited - a.visited),
    ),
    completed: computed(() =>
      state.value.entries.filter((e) => e.status === 'done'),
    ),
  };
}
