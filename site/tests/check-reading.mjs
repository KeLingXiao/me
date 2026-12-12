import assert from 'node:assert/strict';
import {loadTypeScript} from './helpers/typescript.mjs';

let mount, unmount, navigate;
const events = new Map(),
  frames = new Map(),
  timers = new Map();
const saved = [],
  visits = [];
const route = {path: '/notes/first'};
const article = {value: {title: 'First'}};
const page = {value: {isNotFound: false}};
let nextId = 0,
  disconnected = 0;
const window = {
  scrollY: 0,
  innerHeight: 600,
  location: {hash: ''},
  addEventListener: (name, fn) => events.set(name, fn),
  removeEventListener: (name) => events.delete(name),
  scrollTo: ({top}) => {
    window.scrollY = top;
  },
};
const content = {
  getBoundingClientRect: () => ({bottom: 1200 - window.scrollY}),
};
let shift = 0;
const heading = (top, textContent) => ({
  id: textContent,
  textContent,
  getBoundingClientRect: () => ({top: top + shift - window.scrollY}),
});
const vue = {
  ref: (value) => ({value}),
  nextTick: () => Promise.resolve(),
  onMounted: (fn) => {
    mount = fn;
  },
  onUnmounted: (fn) => {
    unmount = fn;
  },
  watch: (_source, fn) => {
    navigate = fn;
  },
};
const {useReadingProgress} = loadTypeScript(
  new URL(
    '../.vitepress/theme/features/reader/use-reading-progress.ts',
    import.meta.url,
  ),
  {
    window,
    document: {
      querySelector: () => content,
      querySelectorAll: () => [heading(100, 'First'), heading(500, 'Second')],
    },
    ResizeObserver: class {
      observe() {}
      disconnect() {
        disconnected++;
      }
    },
    localStorage: {getItem: () => null},
    requestAnimationFrame: (fn) => {
      frames.set(++nextId, fn);
      return nextId;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    setTimeout: (fn) => {
      timers.set(++nextId, fn);
      return nextId;
    },
    clearTimeout: (id) => timers.delete(id),
    require: (name) => {
      if (name === 'vue') return vue;
      if (name === 'vitepress')
        return {useRoute: () => route, useData: () => ({page})};
      if (name === './learning')
        return {
          loadLearning() {},
          useLearning: () => ({
            visit: (...args) => visits.push(args),
            update: (...args) => saved.push(args),
            entry: () =>
              saved.length
                ? {position: 300, anchor: 'First', delta: 200}
                : {position: 400},
          }),
        };
      throw new Error(name);
    },
  },
);
const state = useReadingProgress(article);
mount();
await new Promise(setImmediate);
assert.equal(state.resume.value, 400);
assert.equal(visits[0][0], '/notes/first');
state.continueReading();
assert.equal(window.scrollY, 400);
window.scrollY = 300;
events.get('scroll')();
for (const fn of frames.values()) fn();
frames.clear();
assert.equal(state.progress.value, 50);
for (const fn of timers.values()) fn();
timers.clear();
assert.equal(saved.at(-1)[0], '/notes/first');
assert.equal(saved.at(-1)[2], 300);
assert.equal(saved.at(-1)[3], 'First');
assert.equal(saved.at(-1)[4], 'First');
assert.equal(saved.at(-1)[5], 200);
shift = 100;
state.measureReading();
state.resume.value = 300;
state.continueReading();
assert.equal(window.scrollY, 400);
shift = 150;
state.measureReading();
assert.equal(window.scrollY, 450);
events.get('wheel')();
shift = 200;
state.measureReading();
assert.equal(window.scrollY, 450, 'do not move after user scroll');

route.path = '/';
article.value = undefined;
navigate();
await new Promise(setImmediate);
assert.equal(state.progress.value, 0);
assert.equal(state.resume.value, 0);
unmount();
assert.equal(events.size, 0);
assert.ok(disconnected > 0);

const storage = new Map([
  ['interview-reader-v1', JSON.stringify({size: 20, bookmarks: ['legacy']})],
]);
const {useReaderPreferences} = loadTypeScript(
  new URL(
    '../.vitepress/theme/features/reader/use-reader-preferences.ts',
    import.meta.url,
  ),
  {
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    require: () => vue,
  },
);
const preferences = useReaderPreferences();
mount();
assert.equal(preferences.size.value, 20);
preferences.setSize(10);
assert.equal(preferences.size.value, 22);
assert.equal(
  JSON.parse(storage.get('interview-reader-v1')).bookmarks[0],
  'legacy',
);
preferences.setSize(-100);
assert.equal(preferences.size.value, 14);
console.log(
  'PASS: reading resume, progress, route changes, lifecycle cleanup and persisted preferences',
);
