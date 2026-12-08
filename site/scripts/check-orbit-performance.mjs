import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(
  new URL('../.vitepress/theme/celestial-orbit.js', import.meta.url),
  'utf8',
);
function fixture(mobile, randomValue = 0.15) {
  const calls = {};
  let labels = 0;
  const gradient = {addColorStop() {}};
  const context = new Proxy(
    {},
    {
      get(target, key) {
        return (
          target[key] ??
          (target[key] = (...args) => {
            calls[key] = (calls[key] || 0) + 1;
            return key === 'createRadialGradient' ||
              key === 'createLinearGradient'
              ? gradient
              : undefined;
          })
        );
      },
    },
  );
  const canvas = () => ({
    width: 0,
    height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({
      width: mobile ? 390 : 1200,
      height: mobile ? 350 : 590,
    }),
    addEventListener() {},
    setPointerCapture() {},
  });
  let requested = 0;
  const fixtureMath = Object.create(Math);
  fixtureMath.random = () => randomValue;
  const sandbox = {
    clearTimeout,
    AbortController,
    Math,
    Map,
    window: {
      devicePixelRatio: 3,
      matchMedia: (q) => ({matches: q.includes('max-width') && mobile}),
    },
    document: {hidden: false, createElement: canvas, addEventListener() {}},
    IntersectionObserver: class {
      observe() {}
      disconnect() {}
    },
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: () => ++requested,
    cancelAnimationFrame() {},
  };
  vm.createContext(sandbox);
  sandbox.Math = fixtureMath;
  vm.runInContext(
    fs
      .readFileSync(
        new URL('../.vitepress/theme/orbit-layout.js', import.meta.url),
        'utf8',
      )
      .replace('export class', 'class') +
      '\n' +
      source
        .replace("import {OrbitLayout} from './orbit-layout.js';", '')
        .replaceAll('import.meta.url', '"file:///orbit.js"')
        .replace('export class CelestialOrbit', 'class CelestialOrbit') +
      ';globalThis.Scene=CelestialOrbit',
    sandbox,
  );
  const scene = new sandbox.Scene(
    canvas(),
    Array.from({length: 41}, (_, i) => ({url: `/${i}`, title: `Article ${i}`})),
    (bodies) => {
      labels = bodies.length;
    },
  );
  const snapshot = () => ({...calls});
  const delta = (previous, name) => (calls[name] || 0) - (previous[name] || 0);
  return {
    scene,
    calls,
    snapshot,
    delta,
    get labels() {
      return labels;
    },
  };
}
for (const mobile of [false, true]) {
  // Execute the real worker handler with structured-cloned input and compare
  // its placements with the synchronous compatibility path.
  const inputScene = fixture(mobile).scene;
  const payload = structuredClone(
    Object.fromEntries(
      [
        'width',
        'height',
        'centerX',
        'centerY',
        'focalLength',
        'camera',
        'config',
        'mobile',
        'tau',
        'particles',
        'orbits',
      ].map((key) => [key, inputScene[key]]),
    ),
  );
  payload.layoutSeed = 12345;
  let placements;
  const workerScope = {
    self: {
      postMessage: (data) => {
        placements = data;
      },
    },
  };
  vm.createContext(workerScope);
  const layoutSource = fs.readFileSync(
    new URL('../.vitepress/theme/orbit-layout.js', import.meta.url),
    'utf8',
  );
  const workerSource = fs.readFileSync(
    new URL(
      '../.vitepress/theme/workers/orbit-layout.worker.js',
      import.meta.url,
    ),
    'utf8',
  );
  vm.runInContext(
    layoutSource.replace('export class', 'class') +
      '\n' +
      workerSource.replace(
        "import {OrbitLayout} from '../orbit-layout.js';",
        '',
      ),
    workerScope,
  );
  workerScope.self.onmessage({data: structuredClone(payload)});
  Object.assign(inputScene, payload, {articlesPlaced: false});
  inputScene.solveArticles();
  assert.equal(
    JSON.stringify(placements),
    JSON.stringify(
      inputScene.particles.map((particle) => ({
        orbit: inputScene.orbits.indexOf(particle.orbit),
        phase: particle.phase,
        caption: particle.caption,
      })),
    ),
    'worker and fallback must produce identical placements',
  );
  inputScene.destroy();
  const f = fixture(mobile),
    {scene} = f;
  const layout = scene.particles.map((p) => [
    scene.orbits.indexOf(p.orbit),
    p.phase,
    p.caption,
  ]);
  const initial = scene.bodies.map((b) => b.position);
  const spanX =
    Math.max(...initial.map((p) => p.x)) - Math.min(...initial.map((p) => p.x));
  const spanY =
    Math.max(...initial.map((p) => p.y)) - Math.min(...initial.map((p) => p.y));
  assert.ok(
    spanX > scene.width * 0.55 && spanY > scene.height * 0.4,
    'article stars must occupy the outer scene in both axes',
  );
  assert.ok(
    scene.particles.filter((p) => scene.orbits.indexOf(p.orbit) >= 29).length >=
      scene.particles.length * 0.5,
    'at least half the articles must use the outer inclined paths',
  );
  const alternative = fixture(mobile, 0.87);
  assert.notDeepEqual(
    layout,
    alternative.scene.particles.map((p) => [
      alternative.scene.orbits.indexOf(p.orbit),
      p.phase,
      p.caption,
    ]),
    'each initialization must randomize article assignments',
  );
  alternative.scene.destroy();
  scene.placeArticles();
  assert.deepEqual(
    scene.particles.map((p) => [
      scene.orbits.indexOf(p.orbit),
      p.phase,
      p.caption,
    ]),
    layout,
    'initial placement must run only once',
  );
  // A warm, stationary camera must reuse geometry and expensive gradient layers.
  const before = f.snapshot();
  for (let i = 0; i < 60; i++) {
    scene.time = i / 60;
    scene.render();
  }
  const warmSegments = f.delta(before, 'lineTo');
  assert.equal(
    f.delta(before, 'createRadialGradient'),
    0,
    'background/core gradients must be cached',
  );
  assert.equal(
    f.labels,
    41,
    'every real article must retain a label and particle',
  );
  assert.equal(scene.particles.length, 41);
  assert.ok(
    f.delta(before, 'lineTo') <= 60 * 41 * scene.config.trailSegments,
    'stationary rings must not be rebuilt',
  );
  assert.ok(
    scene.canvas.width <=
      Math.round((mobile ? 390 : 1200) * (mobile ? 1.25 : 2)),
  );
  // Preserve the reference camera projection, including inclined orbits.
  const orbit = scene.orbits[32],
    angle = 1.23,
    p = scene.project(orbit, angle);
  const x = orbit.radius * Math.cos(angle),
    y = orbit.radius * Math.sin(angle) * Math.sin(orbit.inclination),
    z = orbit.radius * Math.sin(angle) * Math.cos(orbit.inclination);
  const rotation = orbit.rotation + scene.camera.yaw,
    rx = x * Math.cos(rotation) + z * Math.sin(rotation),
    rz = -x * Math.sin(rotation) + z * Math.cos(rotation);
  const ry =
      y * Math.cos(scene.camera.pitch) - rz * Math.sin(scene.camera.pitch),
    depth =
      y * Math.sin(scene.camera.pitch) + rz * Math.cos(scene.camera.pitch),
    factor = scene.focalLength / (6 - depth);
  assert.ok(Math.abs(p.x - (scene.centerX + rx * factor)) < 1e-8);
  assert.ok(Math.abs(p.y - (scene.centerY - ry * factor)) < 1e-8);
  const cached = f.snapshot();
  scene.setScrollZoom(1.5, true);
  assert.ok(
    f.delta(cached, 'createRadialGradient') === 0,
    'zoom must reuse the cached layer',
  );
  const zoomed = f.snapshot();
  scene.render();
  assert.deepEqual(
    scene.particles.map((p) => [
      scene.orbits.indexOf(p.orbit),
      p.phase,
      p.caption,
    ]),
    layout,
    'rendering and scroll zoom must never rearrange article assignments',
  );
  assert.equal(f.delta(zoomed, 'createRadialGradient'), 0);
  scene.stop();
  scene.held = true;
  scene.animate(1000);
  assert.equal(scene.frameId, null, 'hover freeze must stop requesting frames');
  scene.held = false;
  scene.paused = true;
  scene.animate(1100);
  assert.equal(scene.frameId, null, 'pause must stop requesting frames');
  scene.stop();
  scene.paused = false;
  scene.animate(2000);
  const cadence = f.snapshot();
  scene.animate(2016);
  assert.equal(
    f.delta(cadence, 'clearRect'),
    mobile ? 0 : 1,
    'only touch devices throttle frames to 30 fps',
  );
  scene.animate(2034);
  assert.ok(
    f.delta(cadence, 'clearRect') > 0,
    'animation must resume on the next eligible frame',
  );
  scene.destroy();
  scene.start();
  assert.equal(scene.frameId, null, 'destroyed scenes must stay stopped');
  console.log(
    `PASS ${mobile ? 'mobile' : 'desktop'}: ${scene.config.orbitCount} rings cached, ${scene.particles.length} article particles preserved, ${warmSegments / 60} line segments per warm frame; projection, zoom, frame cadence, pause and cleanup checked`,
  );
}
