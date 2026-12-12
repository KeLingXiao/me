import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {createSearchSession} from '../.vitepress/theme/features/reader/search-session.ts';
const source = fs.readFileSync(
  new URL(
    '../.vitepress/theme/features/code/workers/search.worker.ts',
    import.meta.url,
  ),
  'utf8',
);
const script = ts.transpileModule(source, {
  compilerOptions: {target: ts.ScriptTarget.ES2022},
}).outputText;
let id = 0,
  requests = [],
  reply;
function newWorker() {
  const self = {postMessage: (value) => (reply = value)};
  vm.runInNewContext(script, {self});
  return self;
}
let worker = newWorker();
const request = async (input) => {
  requests.push(input);
  worker.onmessage({data: {id: ++id, input}});
  if (reply.error) throw new Error(reply.error);
  return reply.result;
};
const search = createSearchSession(request);
const text = 'A.b a.b Axb';
assert.deepEqual(await search({version: 1, text, keyword: 'a.b'}), [
  [0, 3],
  [4, 7],
]);
assert.equal(requests[0].text, text);
assert.deepEqual(await search({version: 1, text, keyword: 'axb'}), [[8, 11]]);
assert.equal(
  Object.hasOwn(requests[1], 'text'),
  false,
  'successive keywords do not transfer article text',
);
worker = newWorker(); // Simulate WorkerTaskClient idle retirement.
assert.deepEqual(await search({version: 1, text, keyword: 'a.b'}), [
  [0, 3],
  [4, 7],
]);
assert.equal(Object.hasOwn(requests[2], 'text'), false);
assert.equal(
  requests[3].text,
  text,
  'retired worker receives text only after a cache miss',
);
assert.deepEqual(await search({version: 2, text: 'new text', keyword: 'new'}), [
  [0, 3],
]);
assert.equal(
  requests.at(-1).text,
  'new text',
  'changed article versions upload fresh text',
);
assert.equal(
  (await search({version: 3, text: 'x'.repeat(2000), keyword: 'x'})).length,
  500,
);
const abort = new AbortController();
abort.abort();
const before = requests.length;
await assert.rejects(
  search({version: 3, text: 'x', keyword: 'x'}, abort.signal),
  {name: 'AbortError'},
);
assert.equal(requests.length, before);
let release,
  calls = 0;
const pending = createSearchSession(() => {
  calls++;
  return new Promise((resolve) => (release = resolve));
});
const cancel = new AbortController();
const result = pending({version: 10, text: 'old', keyword: 'o'}, cancel.signal);
cancel.abort();
release('{"missing":true}');
await assert.rejects(result, {name: 'AbortError'});
assert.equal(calls, 1, 'cancelled lookups must not resend the old article');
console.log(
  'PASS: versioned search text, keyword-only messages, idle recovery, article changes, limits and cancellation',
);
