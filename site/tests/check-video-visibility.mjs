import assert from 'node:assert/strict';
import {observeVideoVisibility} from '../.vitepress/theme/components/video-visibility.ts';
const doc = new EventTarget();
doc.hidden = false;
globalThis.document = doc;
let observe,
  disconnected = false;
globalThis.IntersectionObserver = class {
  constructor(callback) {
    observe = callback;
  }
  observe() {}
  disconnect() {
    disconnected = true;
  }
};
const video = new EventTarget();
video.paused = false;
let pauses = 0;
video.pause = () => {
  video.paused = true;
  pauses++;
};
const dispose = observeVideoVisibility(video);
assert.equal(pauses, 0);
observe([{isIntersecting: false}]);
assert.equal(pauses, 1);
observe([{isIntersecting: true}]);
assert.equal(video.paused, true, 'returning must not resume playback');
video.paused = false;
doc.hidden = true;
doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(pauses, 2);
video.paused = false;
video.dispatchEvent(new Event('play'));
assert.equal(pauses, 3, 'background playback must pause');
dispose();
assert.equal(disconnected, true);
video.paused = false;
doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(pauses, 3, 'cleanup removes listeners');
console.log('Video visibility checks passed');
