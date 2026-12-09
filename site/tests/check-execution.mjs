import assert from 'node:assert/strict';
import {loadTypeScript} from './helpers/typescript.mjs';

function fixture({
  compile = async (code) => code,
  postMessage,
  factoryError,
} = {}) {
  const timers = new Map(),
    states = [],
    output = [],
    runtimes = [];
  let timerId = 0;
  const {createExecutor} = loadTypeScript(
    new URL('../.vitepress/theme/features/code/execution.ts', import.meta.url),
    {
      AbortController,
      Error,
      setTimeout: (fn, delay) => {
        timers.set(++timerId, {fn, delay});
        return timerId;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  );
  const executor = createExecutor({
    compile,
    createRuntime: () => {
      if (factoryError) throw new Error(factoryError);
      const runtime = {
        sent: [],
        terminated: 0,
        postMessage(payload) {
          this.sent.push(payload);
          postMessage?.(this);
        },
        terminate() {
          this.terminated++;
        },
      };
      runtimes.push(runtime);
      return runtime;
    },
    onState: (state) => states.push(state),
    onOutput: (text) => output.push(text),
  });
  const fire = (delay) => {
    const timer = [...timers.entries()].find(
      ([, value]) => value.delay === delay,
    );
    assert.ok(timer, `missing ${delay}ms timer`);
    timers.delete(timer[0]);
    timer[1].fn();
  };
  return {executor, timers, states, output, runtimes, fire};
}
const request = {language: 'javascript', code: 'console.log(42)', input: '{}'};
const send = (runtime, type, text = '') =>
  runtime.onmessage?.({data: {type, text}});

const success = fixture();
const completed = success.executor.execute(request);
const runtime = success.runtimes[0];
assert.equal([...success.timers.values()][0].delay, 30000);
send(runtime, 'ready');
assert.equal([...success.timers.values()][0].delay, 3000);
send(runtime, 'ready');
assert.equal(
  success.timers.size,
  1,
  'duplicate ready cannot extend the execution deadline',
);
send(runtime, 'log', '42');
const lateMessage = runtime.onmessage;
send(runtime, 'done', '执行完成');
const result = await completed;
assert.equal(result.phase, 'completed');
assert.deepEqual([...result.logs], ['42']);
assert.deepEqual(
  success.states.map((state) => state.phase),
  ['preparing', 'running', 'completed'],
);
assert.equal(runtime.terminated, 1);
assert.equal(success.timers.size, 0);
lateMessage({data: {type: 'error', text: 'late'}});
assert.deepEqual(success.output, ['42', '执行完成']);

let compiled, signal;
const compiling = fixture({
  compile: (_code, abort) => {
    signal = abort;
    return new Promise((resolve) => {
      compiled = resolve;
    });
  },
});
const cancelled = compiling.executor.execute({
  ...request,
  language: 'typescript',
});
compiling.executor.cancel();
assert.equal((await cancelled).phase, 'cancelled');
assert.equal(signal.aborted, true);
compiled('compiled');
await new Promise(setImmediate);
assert.equal(
  compiling.runtimes[0].sent.length,
  0,
  'cancelled compilation must never submit code',
);
assert.equal(compiling.runtimes[0].terminated, 1);
assert.equal(compiling.timers.size, 0);

const replacement = fixture();
const previous = replacement.executor.execute(request);
const stale = replacement.runtimes[0].onmessage;
const latest = replacement.executor.execute(request);
assert.equal((await previous).phase, 'cancelled');
stale({data: {type: 'done', text: 'old'}});
send(replacement.runtimes[1], 'done', 'new');
assert.equal((await latest).phase, 'completed');
assert.deepEqual(replacement.output, ['new']);

for (const [ready, delay, stage] of [
  [false, 30000, 'preparation'],
  [true, 3000, 'execution'],
]) {
  const f = fixture();
  const task = f.executor.execute(request);
  if (ready) send(f.runtimes[0], 'ready');
  f.fire(delay);
  assert.equal((await task).phase, 'timed-out');
  assert.equal(f.states.at(-1).stage, stage);
  assert.equal(f.runtimes[0].terminated, 1);
  assert.equal(f.timers.size, 0);
}

for (const input of [
  {...request, input: 'invalid'},
  {...request, language: 'python'},
]) {
  const f = fixture();
  assert.equal((await f.executor.execute(input)).phase, 'failed');
  assert.equal(f.runtimes.length, 0);
}
const compileFailure = fixture({
  compile: async () => {
    throw new Error('compile error');
  },
});
assert.equal(
  (await compileFailure.executor.execute({...request, language: 'typescript'}))
    .phase,
  'failed',
);
assert.equal(compileFailure.runtimes[0].terminated, 1);
assert.equal(compileFailure.timers.size, 0);
const failedFactory = fixture({factoryError: 'unavailable'});
assert.equal((await failedFactory.executor.execute(request)).phase, 'failed');
const failedSubmit = fixture({
  postMessage: () => {
    throw new Error('submit error');
  },
});
assert.equal((await failedSubmit.executor.execute(request)).phase, 'failed');
assert.equal(failedSubmit.runtimes[0].terminated, 1);
const transportError = fixture();
const errored = transportError.executor.execute(request);
transportError.runtimes[0].onerror({message: 'runtime failed'});
assert.equal((await errored).phase, 'failed');
assert.equal(transportError.timers.size, 0);

const immediate = fixture({
  postMessage: (worker) => {
    send(worker, 'ready');
    send(worker, 'log', 'sync');
    send(worker, 'done', 'done');
  },
});
assert.equal(
  (await immediate.executor.execute(request)).phase,
  'completed',
  'synchronous transports obey the same result contract',
);
assert.equal(immediate.runtimes[0].terminated, 1);
console.log(
  'PASS: execution phases, exact-once cleanup, cancellation, stale results, deadlines and runtime substitution',
);
