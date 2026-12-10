import assert from 'node:assert/strict';
import {loadTypeScript} from './helpers/typescript.mjs';

const timers = new Map();
let sequence = 0;
const {createPayloadCache} = loadTypeScript(
  new URL('../.vitepress/theme/payload-cache.ts', import.meta.url),
  {
    AbortController,
    Error,
    setTimeout(callback) {
      timers.set(++sequence, callback);
      return sequence;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  },
);
const requests = [];
const load = createPayloadCache(
  (url, {signal}) =>
    new Promise((resolve, reject) => {
      requests.push({url, signal, resolve, reject});
    }),
  {capacity: 1, timeout: 100},
);
const flush = () => new Promise(setImmediate);
const ok = (value) => ({ok: true, json: async () => value});
const old = load('/a');
const oldFailure = assert.rejects(old, /old failure/);
assert.equal(load('/a'), old, 'concurrent consumers share requests');
const other = load('/b');
const replacement = load('/a');
await flush();
requests[0].reject(new Error('old failure'));
await oldFailure;
assert.equal(
  load('/a'),
  replacement,
  'evicted old failures cannot delete replacements',
);
requests[1].resolve(ok('b'));
requests[2].resolve(ok('new a'));
assert.equal(await other, 'b');
assert.equal(await replacement, 'new a');
assert.equal(timers.size, 0);

const timeout = load('/slow');
const timedOut = assert.rejects(timeout, /超时/);
await flush();
const slow = requests.at(-1);
[...timers.values()][0]();
await timedOut;
assert.equal(slow.signal.aborted, true);
assert.equal(timers.size, 0);
const retry = load('/slow');
await flush();
slow.resolve(ok('late'));
await flush();
assert.equal(
  load('/slow'),
  retry,
  'late completion cannot replace retry results',
);
requests.at(-1).resolve(ok('retried'));
assert.equal(await retry, 'retried');

const failed = load('/error');
const rejected = assert.rejects(failed, /失败/);
await flush();
requests.at(-1).resolve({ok: false});
await rejected;
const malformed = load('/error');
const badJSON = assert.rejects(malformed, /JSON/);
await flush();
requests.at(-1).resolve({
  ok: true,
  json: async () => {
    throw new Error('invalid JSON');
  },
});
await badJSON;
assert.equal(timers.size, 0);
const bodyTimeout = load('/body');
const bodyRejected = assert.rejects(bodyTimeout, /超时/);
await flush();
requests.at(-1).resolve({ok: true, json: () => new Promise(() => {})});
await flush();
[...timers.values()][0]();
await bodyRejected;
assert.equal(timers.size, 0, 'deadline includes reading and parsing the body');
console.log(
  'PASS: shared requests, eviction races, deadlines, aborts, retries, late completions and response errors',
);
