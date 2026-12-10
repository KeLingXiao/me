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

const state = ref<LearningData>(emptyLearning());
const storageAvailable = ref(true);
const storage = createLearningStorage(() => localStorage);
let loaded = false;
function saveReading(entry: LearningEntry) {
  try {
    storage.saveReading(entry);
    storageAvailable.value = true;
  } catch {
    storageAvailable.value = false;
  }
}
function persist() {
  try {
    storage.save(state.value);
    storageAvailable.value = true;
  } catch {
    storageAvailable.value = false;
  }
}
export function loadLearning() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const restored = storage.load();
    state.value = restored.data;
    storageAvailable.value = restored.available;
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
