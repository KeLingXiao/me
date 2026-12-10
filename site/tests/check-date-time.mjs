import assert from 'node:assert/strict';
import {loadTypeScript} from './helpers/typescript.mjs';

const {formatDateTime} = loadTypeScript(
  new URL('../.vitepress/theme/date-time.ts', import.meta.url),
  {Intl, Date},
);
const value = '2026-12-09T21:23:15+09:00';
assert.match(formatDateTime(value, 'en-US', 'America/Los_Angeles'), /04:23:15/);
assert.match(formatDateTime(value, 'ja-JP', 'Asia/Tokyo'), /21:23:15/);
assert.match(formatDateTime(value, 'zh-CN', 'Asia/Shanghai'), /20:23:15/);
assert.match(
  formatDateTime('2026-12-09T00:23:15+09:00', 'en-US', 'America/Los_Angeles'),
  /12\/08\/2026/,
);
assert.equal(
  formatDateTime('2026-12-09', 'en-US', 'America/Los_Angeles'),
  '12/09/2026',
);
assert.equal(formatDateTime(value, 'en-US', 'Asia/Tokyo', true), '12/09/2026');
assert.equal(formatDateTime('invalid', 'en-US'), 'invalid');
assert.equal(formatDateTime('', 'en-US'), '');
console.log(
  'PASS: localized timestamps, timezone day boundaries, calendar dates and invalid values',
);
