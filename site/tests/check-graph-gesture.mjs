import assert from 'node:assert/strict';
import {pinchCamera} from '../.vitepress/theme/features/graph/graph-gesture.ts';
const initial = {
  center: {x: 200, y: 200},
  distance: 100,
  scale: 1,
  offset: {x: 0, y: 0},
};
const zoom = pinchCamera(initial, {x: 100, y: 200}, {x: 300, y: 200});
assert.equal(zoom.scale, 2);
assert.equal(zoom.x, 300);
assert.equal(zoom.y, 200);
// The world point under the old midpoint remains under the new midpoint.
const start = {
  center: {x: 350, y: 250},
  distance: 100,
  scale: 1.4,
  offset: {x: 80, y: -30},
};
const a = {x: 240, y: 260},
  b = {x: 440, y: 300};
const next = pinchCamera(start, a, b);
for (const [axis, origin] of [
  ['x', 500],
  ['y', 400],
]) {
  const world =
    (start.center[axis] - origin - start.offset[axis]) / start.scale;
  assert.ok(
    Math.abs(
      origin + next[axis] + world * next.scale - (a[axis] + b[axis]) / 2,
    ) < 1e-9,
  );
}
assert.equal(pinchCamera(initial, {x: 0, y: 0}, {x: 1000, y: 0}).scale, 3);
assert.equal(pinchCamera(initial, {x: 0, y: 0}, {x: 1, y: 0}).scale, 0.5);
const coincident = pinchCamera(
  {...initial, distance: 0},
  {x: 10, y: 10},
  {x: 10, y: 10},
);
assert.ok(Number.isFinite(coincident.x) && Number.isFinite(coincident.y));
console.log(
  'PASS: pinch anchoring, moving midpoint, zoom bounds and coincident fingers',
);
