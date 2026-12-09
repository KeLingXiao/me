import assert from 'node:assert/strict';
import {createPageMotion} from '../.vitepress/theme/features/reader/page-motion.ts';

const motion = createPageMotion();
const animations = [];
const element = {
  animate() {
    const animation = {
      cancelled: false,
      cancel() {
        this.cancelled = true;
      },
    };
    animations.push(animation);
    return animation;
  },
};
motion.enter(element, false);
motion.enter(element, false);
assert.equal(
  animations[0].cancelled,
  true,
  'rapid navigation cancels the previous animation',
);
motion.enter(element, true);
assert.equal(
  animations[1].cancelled,
  true,
  'reduced motion stops an in-flight animation',
);
assert.equal(
  animations.length,
  2,
  'reduced motion must not start a new animation',
);
motion.enter(null, false);
motion.enter({}, false);
motion.enter(element, false);
motion.stop();
assert.equal(
  animations.at(-1).cancelled,
  true,
  'unmount cancels the active animation',
);
console.log(
  'PASS: rapid navigation, reduced motion, missing animation support and unmount cleanup',
);
