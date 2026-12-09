import assert from 'node:assert/strict';
import {bindOrbitInteractions} from '../.vitepress/theme/features/home/orbit-interactions.js';
const originalIntersection = globalThis.IntersectionObserver;
const originalResize = globalThis.ResizeObserver;
let intersection,
  resize,
  disconnected = 0,
  changes = 0,
  visible,
  hidden;
const handlers = new Map(),
  events = new Map();
try {
  globalThis.IntersectionObserver = class {
    constructor(fn) {
      intersection = fn;
    }
    observe() {}
    disconnect() {
      disconnected++;
    }
  };
  globalThis.ResizeObserver = class {
    constructor(fn) {
      resize = fn;
    }
    observe() {}
    disconnect() {
      disconnected++;
    }
  };
  const camera = {targetYaw: -0.37, targetPitch: 0.59};
  const document = {
    hidden: false,
    addEventListener: (name, fn) => events.set(name, fn),
  };
  const controller = new AbortController();
  const dispose = bindOrbitInteractions({
    canvas: {
      addEventListener: (name, fn, options) => {
        assert.equal(options.signal, controller.signal);
        handlers.set(name, fn);
      },
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 1000,
        height: 500,
      }),
      setPointerCapture() {},
    },
    camera,
    document,
    signal: controller.signal,
    onChange: () => changes++,
    onResize: () => changes++,
    onVisibility: (value) => {
      visible = value;
    },
    onHidden: (value) => {
      hidden = value;
    },
  });
  handlers.get('pointermove')({
    pointerType: 'mouse',
    clientX: 500,
    clientY: 250,
  });
  assert.equal(camera.targetYaw, -0.37);
  assert.equal(camera.targetPitch, 0.59);
  handlers.get('pointerdown')({clientX: 500, clientY: 250, pointerId: 1});
  handlers.get('pointermove')({clientX: 600, clientY: 500});
  assert.ok(Math.abs(camera.targetYaw - 0.33) < 1e-8);
  assert.equal(camera.targetPitch, 1.4);
  handlers.get('pointerup')();
  handlers.get('pointerleave')();
  assert.equal(camera.targetYaw, -0.37);
  intersection([{isIntersecting: false}]);
  assert.equal(visible, false);
  document.hidden = true;
  events.get('visibilitychange')();
  assert.equal(hidden, true);
  resize();
  assert.ok(changes > 0);
  dispose();
  assert.equal(disconnected, 2);
} finally {
  if (originalIntersection)
    globalThis.IntersectionObserver = originalIntersection;
  else delete globalThis.IntersectionObserver;
  if (originalResize) globalThis.ResizeObserver = originalResize;
  else delete globalThis.ResizeObserver;
}
console.log(
  'PASS: orbit pointer controls, camera bounds, visibility and observer cleanup',
);
