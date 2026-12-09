import {CelestialOrbit} from '../celestial-orbit.js';
let scene;
let buffer;
let lastSent = -Infinity;
let positionDirty = false;
let messageInterval = 1000 / 60;
const documentState = {
  hidden: false,
  createElement: () => new OffscreenCanvas(1, 1),
};
class WorkerScene extends CelestialOrbit {
  bindEvents() {}
  render() {
    // Do not advance the visible canvas while the main thread still owns its
    // matching label packet. The buffer handshake bounds both lag and work.
    if (!buffer) {
      positionDirty = true;
      return;
    }
    super.render();
  }
}
const capable =
  typeof OffscreenCanvas !== 'undefined' &&
  typeof requestAnimationFrame === 'function' &&
  !!new OffscreenCanvas(1, 1).getContext('2d');
self.postMessage({type: 'capability', capable});
self.onmessage = ({data}) => {
  if (data.type === 'init') {
    const {canvas, staticCanvas, articles, bounds, mobile, dpr, paused} = data;
    messageInterval = 1000 / (mobile ? 30 : 60);
    canvas.getBoundingClientRect = () => bounds;
    staticCanvas.style = {};
    buffer = new Float32Array(articles.length * 3);
    const environment = {
      worker: true,
      document: documentState,
      window: {
        devicePixelRatio: dpr,
        matchMedia: (query) => ({
          matches: query.includes('max-width') ? mobile : paused,
        }),
      },
    };
    scene = new WorkerScene(
      canvas,
      articles,
      (bodies) => {
        const now = performance.now();
        if (!buffer || now - lastSent < messageInterval - 1) {
          positionDirty = true;
          return;
        }
        positionDirty = false;
        for (const body of bodies) {
          const offset = body.particle.transportIndex * 3;
          buffer[offset] = body.position.x;
          buffer[offset + 1] = body.position.y;
          buffer[offset + 2] =
            body.particle.caption === 'left'
              ? 1
              : body.particle.caption === 'below'
                ? 2
                : 0;
        }
        self.postMessage(
          {type: 'positions', buffer, zoom: scene?.scrollZoom ?? 1},
          [buffer.buffer],
        );
        buffer = null;
        lastSent = now;
      },
      staticCanvas,
      environment,
    );
    self.postMessage({type: 'ready'});
  } else if (data.type === 'recycle') {
    buffer = data.buffer;
    if (positionDirty && scene) {
      positionDirty = false;
      scene.start();
    }
  } else if (data.type === 'state' && scene) {
    const {state} = data;
    Object.assign(scene.camera, state.camera);
    scene.paused = state.paused;
    scene.held = state.held;
    scene.visible = state.visible;
    documentState.hidden = state.hidden;
    if (state.bounds) {
      scene.canvas.getBoundingClientRect = () => state.bounds;
      scene.environment.window.devicePixelRatio = state.dpr;
      scene.resize();
    }
    scene.setScrollZoom(state.zoom, state.immediate);
    if (!scene.visible || documentState.hidden) scene.stop();
    else scene.start();
  }
};
