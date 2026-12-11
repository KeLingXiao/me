import assert from 'node:assert/strict';
import {createHighlightCache} from '../.vitepress/theme/features/code/highlight-cache.ts';
let requests = 0;
const cache = createHighlightCache(async (input) => {
  requests++;
  return 'html:' + input.code;
}, 120);
const input = {code: 'first', language: 'js', channel: 'one'};
assert.equal(await cache(input), 'html:first');
assert.equal(await cache({...input, channel: 'two'}), 'html:first');
assert.equal(requests, 1, 'cache bypasses the Worker across editors');
await cache({...input, language: 'python'});
assert.equal(requests, 2, 'language is part of cache identity');
const abort = new AbortController();
abort.abort();
await assert.rejects(cache(input, abort.signal), {name: 'AbortError'});
await cache({...input, code: 'x'.repeat(200)});
await cache({...input, code: 'x'.repeat(200)});
assert.equal(requests, 4, 'oversized entries are not retained');
for (let i = 0; i < 10; i++) await cache({...input, code: String(i)});
await cache(input);
assert.equal(requests, 15, 'old results are evicted');
let calls = 0;
const retry = createHighlightCache(async () => {
  if (++calls === 1) throw new Error('failed');
  return 'ok';
});
await assert.rejects(retry(input));
assert.equal(await retry(input), 'ok');
console.log(
  'PASS: highlight cache identity, cancellation, size limits, eviction and retry',
);
