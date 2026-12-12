import {computed, ref} from 'vue';
import {
  articlePath,
  validPath,
  parseLearning,
  emptyLearning,
  type LearningData,
  type LearningEntry,
} from './learning-data.ts';
import {createLearningStorage} from './learning-storage.ts';
export {articlePath, parseLearning} from './learning-data.ts';
export type {LearningData, LearningEntry} from './learning-data.ts';

export function createLearningStore(
  storage: ReturnType<typeof createLearningStorage>,
  canLoad = () => typeof window !== 'undefined',
) {
  const state = ref<LearningData>(emptyLearning());
  const loadStatus = ref<'unloaded' | 'loaded' | 'failed'>('unloaded');
  const entriesByPath = computed(() => {
    const index = new Map<string, LearningEntry>();
    for (const item of state.value.entries)
      if (!index.has(item.path)) index.set(item.path, item);
    return index;
  });
  const bookmarkPaths = computed(
    () => new Set(state.value.bookmarks.map((item) => item.path)),
  );
  const pending = new Set<string>();
  const pendingCount = ref(0);
  let libraryPending = false;
  const storageAvailable = computed(
    () => loadStatus.value !== 'failed' && pendingCount.value === 0,
  );
  const storageMessage = computed(() =>
    loadStatus.value === 'failed'
      ? '学习记录读取失败，已暂停保存以保护原有数据。请重试读取。'
      : pendingCount.value
        ? '部分数据尚未保存，请重试保存。'
        : '',
  );
  function updatePending() {
    pendingCount.value = pending.size + Number(libraryPending);
  }
  function load() {
    if (loadStatus.value === 'loaded') return true;
    if (!canLoad()) return false;
    try {
      const restored = storage.load();
      state.value = restored.data;
      loadStatus.value = 'loaded';
      if (!restored.available)
        for (const item of restored.data.entries) pending.add(item.path);
      updatePending();
      return true;
    } catch {
      loadStatus.value = 'failed';
      return false;
    }
  }
  function saveReading(item: LearningEntry) {
    pending.add(item.path);
    try {
      storage.saveReading(item);
      pending.delete(item.path);
    } catch {
      /* Keep this record pending even when another save succeeds. */
    }
    updatePending();
  }
  function persist() {
    libraryPending = true;
    try {
      storage.save(state.value);
      libraryPending = false;
    } catch {
      /* Retry against the current in-memory state. */
    }
    updatePending();
  }
  function retryStorage() {
    if (!load()) return false;
    for (const path of [...pending]) {
      const item = entriesByPath.value.get(path);
      if (item) saveReading(item);
      else pending.delete(path);
    }
    if (libraryPending) persist();
    updatePending();
    return storageAvailable.value;
  }
  const entry = (path: string) => entriesByPath.value.get(articlePath(path));
  const bookmarked = (path: string) =>
    bookmarkPaths.value.has(articlePath(path));
  function visit(path: string, title: string) {
    path = articlePath(path);
    if (!validPath(path) || !load()) return;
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
    anchor?: string,
    delta?: number,
  ) {
    if (!load()) return;
    const current = entry(path);
    if (!current) return;
    if (
      current.progress === progress &&
      current.position === position &&
      current.heading === heading &&
      current.anchor === anchor &&
      current.delta === delta
    )
      return;
    Object.assign(current, {progress, position, heading, anchor, delta});
    saveReading(current);
  }
  function toggleDone(path: string, title: string) {
    if (!validPath(path) || !load()) return;
    if (!entry(path)) visit(path, title);
    const current = entry(path)!;
    current.status = current.status === 'done' ? 'learning' : 'done';
    persist();
  }
  function toggleBookmark(path: string, title: string) {
    if (!validPath(path) || !load()) return;
    path = articlePath(path);
    if (bookmarked(path))
      state.value.bookmarks = state.value.bookmarks.filter(
        (e) => e.path !== path,
      );
    else if (validPath(path)) state.value.bookmarks.push({path, title});
    persist();
  }
  function review(id: string) {
    if (!load()) return;
    if (!state.value.reviewed.includes(id)) state.value.reviewed.push(id);
    persist();
  }
  function importData(value: unknown) {
    const imported = parseLearning(value);
    if (!load()) return false;
    state.value = imported;
    pending.clear();
    state.value.entries.forEach(saveReading);
    persist();
    return storageAvailable.value;
  }
  return {
    state,
    storageAvailable,
    loadStatus,
    storageMessage,
    load,
    retryStorage,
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
const learning = createLearningStore(createLearningStorage(() => localStorage));
export const loadLearning = learning.load;
export function useLearning() {
  return learning;
}
