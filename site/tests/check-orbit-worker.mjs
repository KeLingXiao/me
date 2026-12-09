import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(
  new URL(
    '../.vitepress/theme/features/home/celestial-orbit-controller.js',
    import.meta.url,
  ),
  'utf8',
);
function fixture() {
  const frames = new Map();
  let nextFrame = 1;
  let fallbackCount = 0;
  let latest;
  const messages = [];
  const document = {hidden: false};
  class Renderer {
    constructor() {
      fallbackCount++;
    }
    bindEvents() {}
    setScrollZoom() {}
    destroy() {}
  }
  class Worker {
    constructor() {
      latest = this;
    }
    postMessage(message) {
      messages.push(message);
    }
    terminate() {
      this.terminated = true;
    }
  }
  function canvas() {
    return {
      style: {},
      getBoundingClientRect: () => ({width: 390, height: 350}),
      transferControlToOffscreen: () => ({}),
      cloneNode: canvas,
      replaceWith() {},
    };
  }
  const sandbox = {
    bindOrbitInteractions: () => () => {},
    Renderer,
    Worker,
    AbortController,
    document,
    window: {},
    devicePixelRatio: 2,
    matchMedia: () => ({matches: false}),
    URL,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (callback) => {
      const id = nextFrame++;
      frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  vm.createContext(sandbox);
  vm.runInContext(
    source
      .replace(
        "import {bindOrbitInteractions} from './orbit-interactions.js';",
        '',
      )
      .replace(
        "import {CelestialOrbit as Renderer} from './celestial-orbit.js';",
        '',
      )
      .replace('export class', 'class')
      .replaceAll('import.meta.url', '"file:///controller.js"') +
      '\nglobalThis.Controller = CelestialOrbit;',
    sandbox,
  );
  let labelUpdates = 0;
  let transformWrites = 0;
  const staticCanvas = canvas();
  Object.defineProperty(staticCanvas.style, 'transform', {
    set() {
      transformWrites++;
    },
  });
  const controller = new sandbox.Controller(
    canvas(),
    [{url: '/a', title: 'A'}],
    () => labelUpdates++,
    staticCanvas,
  );
  const frame = () => {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback());
  };
  return {
    controller,
    messages,
    frame,
    document,
    worker: () => latest,
    labels: () => labelUpdates,
    transformWrites: () => transformWrites,
    fallbacks: () => fallbackCount,
  };
}
const active = fixture();
active.worker().onmessage({data: {type: 'capability', capable: true}});
assert.equal(active.messages[0].type, 'init');
active.worker().onmessage({data: {type: 'ready'}});
active.frame();
active.controller.setHeld(true);
active.frame();
assert.equal(
  active.messages.at(-1).state.held,
  true,
  'focus/hover state immediately reaches the worker',
);
active.controller.setHeld(false);
active.frame();
assert.equal(active.messages.at(-1).state.held, false);
active.controller.setScrollZoom(1.2);
active.controller.setScrollZoom(1.5);
active.frame();
assert.equal(
  active.messages.at(-1).state.zoom,
  1.5,
  'input updates coalesce to latest state',
);
active.document.hidden = true;
active.controller.start();
assert.equal(
  active.messages.at(-1).state.hidden,
  true,
  'hidden tabs notify worker without waiting for RAF',
);
const positions = new Float32Array([12, 34, 1]);
active
  .worker()
  .onmessage({data: {type: 'positions', buffer: positions, zoom: 1.5}});
active.frame();
assert.equal(active.labels(), 1);
assert.equal(
  active.messages.at(-1).buffer,
  positions,
  'same transferable buffer is returned',
);
assert.equal(active.transformWrites(), 1);
active
  .worker()
  .onmessage({data: {type: 'positions', buffer: positions, zoom: 1.5}});
active.frame();
assert.equal(
  active.transformWrites(),
  1,
  'stationary zoom must not rewrite the static layer transform',
);
active
  .worker()
  .onmessage({data: {type: 'positions', buffer: positions, zoom: 1.6}});
active.frame();
assert.equal(
  active.transformWrites(),
  2,
  'zoom changes still update the static layer',
);
const runningWorker = active.worker();
active.controller.destroy();
assert.equal(runningWorker.terminated, true);

const unsupported = fixture();
unsupported.worker().onmessage({data: {type: 'capability', capable: false}});
assert.equal(unsupported.fallbacks(), 1);
unsupported.controller.destroy();

const failed = fixture();
const original = failed.controller.canvas;
failed.worker().onmessage({data: {type: 'capability', capable: true}});
failed.worker().onerror();
assert.notEqual(
  failed.controller.canvas,
  original,
  'transferred surfaces must be replaced before fallback',
);
assert.equal(failed.fallbacks(), 1);
failed.controller.destroy();
console.log(
  'PASS: worker handshake, input coalescing, hidden-tab delivery, buffer recycling, fallback and teardown',
);
