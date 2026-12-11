import assert from 'node:assert/strict';
import {workerIdleMilliseconds} from '../.vitepress/theme/worker-client.ts';
import {getEventListeners} from 'node:events';
import {loadTypeScript} from './helpers/typescript.mjs';

function fixture({factoryError, postMessage, idleMilliseconds = 5} = {}) {
  const timers = new Map(),
    workers = [];
  let timerId = 0;
  const {WorkerTaskClient} = loadTypeScript(
    new URL('../.vitepress/theme/worker-client.ts', import.meta.url),
    {
      Error,
      DOMException,
      setTimeout: (callback, delay) => {
        timers.set(++timerId, {callback, delay});
        return timerId;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  );
  const client = new WorkerTaskClient(() => {
    if (factoryError) {
      const message = factoryError;
      factoryError = undefined;
      throw new Error(message);
    }
    const worker = {
      sent: [],
      terminated: 0,
      postMessage(message) {
        this.sent.push(message);
        postMessage?.(this, message);
      },
      terminate() {
        this.terminated++;
      },
    };
    workers.push(worker);
    return worker;
  }, idleMilliseconds);
  function retire() {
    assert.equal(timers.size, 1);
    const [id, timer] = [...timers][0];
    assert.equal(timer.delay, idleMilliseconds);
    timers.delete(id);
    timer.callback();
  }
  return {client, workers, timers, retire};
}
const reply = (worker, id, result) => worker.onmessage({data: {id, result}});

const concurrent = fixture();
assert.equal(
  concurrent.workers.length,
  0,
  'construction must not create engines',
);
const controller = new AbortController();
controller.abort();
await assert.rejects(concurrent.client.request('aborted', controller.signal), {
  name: 'AbortError',
});
assert.equal(concurrent.workers.length, 0);
// Exported bound methods must retain their instance.
const request = concurrent.client.request;
const a = request('first'),
  b = request('second');
const worker = concurrent.workers[0];
assert.equal(
  concurrent.workers.length,
  1,
  'overlapping requests share one engine',
);
const [first, second] = worker.sent;
reply(worker, second.id, 'second result');
assert.equal(await b, 'second result');
assert.equal(concurrent.timers.size, 0, 'busy engines cannot retire');
reply(worker, first.id, 'first result');
assert.equal(await a, 'first result');
const c = request('reuse');
assert.equal(concurrent.timers.size, 0, 'new work cancels idle retirement');
reply(worker, worker.sent.at(-1).id, 'reuse result');
assert.equal(await c, 'reuse result');
concurrent.retire();
assert.equal(worker.terminated, 1);
assert.equal(worker.onmessage, null);
assert.equal(worker.onerror, null);
const d = request('restart');
assert.equal(concurrent.workers.length, 2);
reply(concurrent.workers[1], concurrent.workers[1].sent[0].id, 'restarted');
assert.equal(await d, 'restarted');
concurrent.client.dispose();
assert.equal(concurrent.timers.size, 0);

const cancellation = fixture();
const abort = new AbortController();
const cancelled = cancellation.client.request('cancel', abort.signal);
const survivor = cancellation.client.request('survive');
assert.equal(getEventListeners(abort.signal, 'abort').length, 1);
abort.abort();
await assert.rejects(cancelled, {name: 'AbortError'});
assert.equal(getEventListeners(abort.signal, 'abort').length, 0);
const busy = cancellation.workers[0];
reply(busy, busy.sent[0].id, 'stale');
assert.equal(cancellation.timers.size, 0);
reply(busy, busy.sent[1].id, 'survived');
assert.equal(await survivor, 'survived');
cancellation.client.dispose();

const errors = fixture();
const bad = errors.client.request('invalid source');
const good = errors.client.request('valid source');
const transport = errors.workers[0];
transport.onmessage({
  data: {id: transport.sent[0].id, error: 'invalid source'},
});
await assert.rejects(bad, /invalid source/);
reply(transport, transport.sent[1].id, 'valid');
assert.equal(await good, 'valid');
const waiting = new AbortController();
const x = errors.client.request('x', waiting.signal),
  y = errors.client.request('y');
const lateError = transport.onerror,
  lateMessage = transport.onmessage;
transport.onerror({});
await Promise.all([
  assert.rejects(x, /unavailable/),
  assert.rejects(y, /unavailable/),
]);
assert.equal(getEventListeners(waiting.signal, 'abort').length, 0);
assert.equal(transport.terminated, 1);
const recovered = errors.client.request('recover');
const replacement = errors.workers[1];
lateError({});
lateMessage({data: {id: replacement.sent[0].id, result: 'outdated'}});
assert.equal(replacement.terminated, 0);
reply(replacement, replacement.sent[0].id, 'recovered');
assert.equal(await recovered, 'recovered');
errors.client.dispose();

const unavailable = fixture({factoryError: 'cannot start'});
await assert.rejects(unavailable.client.request('fail'), /cannot start/);
const retry = unavailable.client.request('retry');
reply(unavailable.workers[0], unavailable.workers[0].sent[0].id, 'retried');
assert.equal(await retry, 'retried');
unavailable.client.dispose();
const clone = fixture({
  postMessage: () => {
    throw new DOMException('Cannot clone input', 'DataCloneError');
  },
});
const cloneSignal = new AbortController();
await assert.rejects(
  clone.client.request(() => {}, cloneSignal.signal),
  {name: 'DataCloneError'},
);
assert.equal(getEventListeners(cloneSignal.signal, 'abort').length, 0);
clone.retire();
assert.equal(clone.workers[0].terminated, 1);

const disposed = fixture(),
  independent = fixture();
const one = new AbortController(),
  two = new AbortController();
const pending = [
  disposed.client.request('one', one.signal),
  disposed.client.request('two', two.signal),
];
const other = independent.client.request('unrelated');
const late = disposed.workers[0].onmessage;
disposed.client.dispose();
disposed.client.dispose();
await Promise.all(
  pending.map((task) => assert.rejects(task, {name: 'AbortError'})),
);
assert.equal(disposed.workers[0].terminated, 1, 'dispose must be idempotent');
assert.equal(disposed.timers.size, 0);
for (const control of [one, two])
  assert.equal(getEventListeners(control.signal, 'abort').length, 0);
late({data: {id: disposed.workers[0].sent[0].id, result: 'late'}});
await assert.rejects(disposed.client.request('closed'), {name: 'AbortError'});
assert.equal(disposed.workers.length, 1, 'disposed clients must never reopen');
assert.equal(
  independent.workers[0].terminated,
  0,
  'clients have separate ownership',
);
reply(independent.workers[0], independent.workers[0].sent[0].id, 'independent');
assert.equal(await other, 'independent');
independent.client.dispose();
const unused = fixture();
unused.client.dispose();
assert.equal(unused.workers.length, 0);

console.log(
  'PASS: lazy worker ownership, concurrent replies, cancellation, error recovery, idle retirement, disposal and instance isolation',
);

assert.deepEqual(workerIdleMilliseconds, {
  highlight: 120_000,
  compile: 180_000,
  search: 30_000,
});
for (const idleMilliseconds of Object.values(workerIdleMilliseconds)) {
  const engine = fixture({idleMilliseconds});
  const result = engine.client.request('first');
  reply(engine.workers[0], engine.workers[0].sent[0].id, 'first');
  await result;
  assert.equal([...engine.timers.values()][0].delay, idleMilliseconds);
  const reused = engine.client.request('after pause');
  assert.equal(engine.workers.length, 1);
  assert.equal(engine.timers.size, 0, 'resumed work clears policy timer');
  reply(engine.workers[0], engine.workers[0].sent.at(-1).id, 'reused');
  await reused;
  engine.retire();
  assert.equal(engine.workers[0].terminated, 1);
  engine.client.dispose();
}
console.log(
  'PASS: per-feature idle policies retain engines until configured retirement and cancel timers on reuse',
);
