import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  localImports,
  resolveSourceFile,
  importedFiles,
} from '../.vitepress/content/source-files.ts';

assert.deepEqual(
  localImports(
    `
  import { value } from './value';
  export { other } from './other';
  import './value';
  const lazy = import('./lazy');
  const legacy = require('../legacy');
  import 'third-party';
  // import './comment';
  const text = "import './string'";
  import(dynamicPath);
`,
    'example.ts',
  ),
  ['./value', './other', './lazy', '../legacy'],
);

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'source-files-'));
try {
  const owner = path.join(root, 'main.ts');
  const source = 'import "./utils"; import "./value.js";';
  fs.writeFileSync(owner, source);
  fs.mkdirSync(path.join(root, 'utils'));
  fs.writeFileSync(
    path.join(root, 'utils/index.ts'),
    'export * from "../value.js";',
  );
  fs.writeFileSync(
    path.join(root, 'value.ts'),
    'import "./main"; export const value = 42;',
  );
  const files = importedFiles(source, owner, root);
  assert.deepEqual(
    files.map((file) => file.name),
    ['utils/index.ts', 'value.ts'],
  );
  fs.writeFileSync(path.join(root, 'value.ts'), 'export const value = 99;');
  assert.ok(importedFiles(source, owner, root)[1].source.includes('99'));
  fs.mkdirSync(path.join(root, 'directory.ts'));
  fs.mkdirSync(path.join(root, '.private'));
  fs.writeFileSync(path.join(root, '.private/hidden.ts'), 'private');
  assert.equal(resolveSourceFile(path.join(root, 'directory.ts'), root), null);
  assert.equal(
    resolveSourceFile(path.join(root, '.private/hidden.ts'), root),
    null,
  );
  assert.equal(resolveSourceFile(path.join(root, '../outside.ts'), root), null);
  assert.equal(importedFiles('import "./missing";', owner, root).length, 0);
  assert.deepEqual(importedFiles('import "./data.json";', owner, root), []);
  fs.writeFileSync(path.join(root, 'data.json'), '{"value":42}');
  const data = importedFiles('import "./data.json";', owner, root)[0];
  assert.equal(data.language, 'json');
  assert.equal(data.source, '{"value":42}');
} finally {
  fs.rmSync(root, {recursive: true, force: true});
}
console.log(
  'PASS: standalone import syntax, file resolution, cycles, source changes and repository boundaries',
);
