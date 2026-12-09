import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const site = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(
  path.join(site, '.vitepress/theme/features/code/runner.worker.js'),
  'utf8',
);
const algorithm = fs.readFileSync(
  path.join(site, 'tests/fixtures/binary-search.js'),
  'utf8',
);
async function execute(code, input) {
  const messages = [];
  const self = {postMessage: (value) => messages.push(value)};
  vm.runInNewContext(source, {self});
  await self.onmessage({data: {code, input}});
  return messages;
}
for (const [nums, target, expected] of [
  [[1, 3, 5, 7, 9], 7, '3'],
  [[], 1, '-1'],
  [[5], 5, '0'],
  [[1, 3, 5], 4, '-1'],
  [[1, 3, 5], 1, '0'],
  [[1, 3, 5], 5, '2'],
]) {
  assert.equal(
    (await execute(algorithm, JSON.stringify({nums, target})))[0].text,
    expected,
  );
}
assert.equal((await execute('throw Error("test")', '{}'))[0].type, 'error');
assert.equal((await execute('let = ;', '{}'))[0].type, 'error');
assert.equal((await execute('', 'invalid'))[0].type, 'error');
assert.equal(
  (await execute('for(let i=0;i<200;i++)console.log(i)', '{}')).filter(
    (message) => message.type === 'log',
  ).length,
  100,
);

console.log('PASS: runner boundaries, errors and log limits');
