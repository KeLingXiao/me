import {
  emptyLearning,
  readingAnchor,
  parseLearning,
  type LearningData,
  type LearningEntry,
} from './learning-data.ts';

interface LearningStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
const key = 'cs-learning-v1';
const readingKey = (path: string) => 'cs-reading-v1:' + path;

// Resolve storage lazily: importing the reader during SSR must not touch the browser.
export function createLearningStorage(getStorage: () => LearningStorage) {
  let lastSaved = '';
  function saveReading(entry: LearningEntry) {
    const storage = getStorage();
    const value = JSON.stringify({
      progress: entry.progress,
      position: entry.position,
      heading: entry.heading,
      ...readingAnchor(entry),
    });
    if (storage.getItem(readingKey(entry.path)) !== value)
      storage.setItem(readingKey(entry.path), value);
  }
  function load() {
    const storage = getStorage();
    const current = storage.getItem(key);
    if (!current) {
      const legacy = JSON.parse(storage.getItem('interview-reader-v1') || '{}');
      return {
        available: true,
        data: parseLearning({
          ...emptyLearning(),
          bookmarks: legacy.bookmarks || [],
        }),
      };
    }
    const data = parseLearning(JSON.parse(current));
    let available = true;
    const migrations: LearningEntry[] = [];
    for (const entry of data.entries) {
      const raw = storage.getItem(readingKey(entry.path));
      let position;
      try {
        position = JSON.parse(raw || 'null');
      } catch {
        // One damaged position must not prevent restoring the rest of the library.
        continue;
      }
      if (
        position &&
        [position.progress, position.position].every(Number.isFinite)
      ) {
        entry.progress = Math.max(0, Math.min(100, position.progress));
        entry.position = Math.max(0, Math.min(1e7, position.position));
        delete entry.anchor;
        delete entry.delta;
        Object.assign(entry, readingAnchor(position));
        entry.heading =
          typeof position.heading === 'string'
            ? position.heading.slice(0, 200)
            : '';
      } else migrations.push(entry);
    }
    // Read all records before migrating, so a failed read never triggers writes.
    for (const entry of migrations) {
      try {
        saveReading(entry);
      } catch {
        available = false;
      }
    }
    return {data, available};
  }
  function save(data: LearningData) {
    const value = JSON.stringify({
      ...data,
      entries: data.entries.map((entry) => ({
        ...entry,
        progress: 0,
        position: 0,
        heading: '',
        anchor: undefined,
        delta: undefined,
      })),
    });
    if (lastSaved === value) return;
    getStorage().setItem(key, value);
    lastSaved = value;
  }
  return {load, save, saveReading};
}
