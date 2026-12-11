import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(
  new URL('../.vitepress/theme/features/graph/graph-drag.ts', import.meta.url),
  'utf8',
);
function load(text) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(text, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {exports},
  );
  return exports.createDragSimulation;
}
// Independent all-pairs broad phase is an oracle for the optimized grid.
const oracle = load(
  source.replace(
    /const cells = new Map[\s\S]*?for \(const j of nearby\) \{/,
    'for (let i = 0; i < nodes.length; i++) { for (let j = i + 1; j < nodes.length; j++) {',
  ),
);
const grid = load(source);
for (const count of [0, 1, 80, 240]) {
  const nodes = Array.from({length: count}, (_, i) => ({
    id: String(i),
    title: String(i),
    x: 40 + ((i * 73) % 880),
    y: 40 + ((i * 47) % 680),
    vx: 0,
    vy: 0,
  }));
  const a = structuredClone(nodes),
    b = structuredClone(nodes);
  const edges = nodes.slice(1).map((n, i) => ({from: String(i), to: n.id}));
  const first = grid(a, edges),
    second = oracle(b, edges);
  for (let frame = 0; frame < 60; frame++) {
    assert.equal(first.step(1 / 60, '0'), second.step(1 / 60, '0'));
    assert.deepEqual(a, b);
  }
}
const messages = [];
const self = {postMessage: (message) => messages.push(message)};
vm.runInNewContext(
  ts.transpileModule(
    fs.readFileSync(
      new URL(
        '../.vitepress/theme/features/code/workers/search.worker.ts',
        import.meta.url,
      ),
      'utf8',
    ),
    {compilerOptions: {target: ts.ScriptTarget.ES2022}},
  ).outputText,
  {self},
);
self.onmessage({data: {id: 1, input: {text: 'A.b a.b Axb', keyword: 'a.b'}}});
assert.deepEqual(JSON.parse(messages.pop().result), [
  [0, 3],
  [4, 7],
]);
self.onmessage({data: {id: 2, input: {text: 'x'.repeat(2000), keyword: 'x'}}});
assert.equal(JSON.parse(messages.pop().result).length, 500);
console.log(
  'PASS: grid matches all-pairs physics over 60 frames, pinned nodes, sparse/dense graphs and worker search bounds',
);
