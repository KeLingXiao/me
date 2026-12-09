import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createMarkdownRenderer} from 'vitepress';
import {codeFileTabs, importedFiles} from '../.vitepress/code-file-tabs.ts';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'code-tabs-'));
try {
  const main = path.join(root, 'main.ts');
  fs.mkdirSync(path.join(root, 'utils'));
  fs.writeFileSync(
    main,
    'import { value } from "./utils";\nimport "./utils/index";\nimport "external-package";\n// import "./fake";\n',
  );
  fs.writeFileSync(
    path.join(root, 'utils/index.ts'),
    'export { value } from "../value.js";\n',
  );
  fs.writeFileSync(
    path.join(root, 'value.ts'),
    'import "./main";\nexport const value = 42;\n',
  );
  fs.writeFileSync(path.join(root, 'fake.ts'), 'not a dependency');
  const files = importedFiles(fs.readFileSync(main, 'utf8'), main, root);
  assert.deepEqual(
    files.map((file) => file.name),
    ['utils/index.ts', 'value.ts'],
  );
  assert.ok(files[1].source.includes('42'));
  assert.equal(importedFiles('import "../outside";', main, root).length, 0);

  const md = await createMarkdownRenderer(root, {
    lineNumbers: true,
    config: (md) => codeFileTabs(md, root),
  });
  const plain = md.render('```ts\nconst value = 42;\n```', {path: main});
  assert.ok(plain.includes('<CodeFileTabs'));
  assert.ok(plain.includes('line-numbers-wrapper'));
  const env = {path: main};
  // Use the real owner for imports, as VitePress does for <<< file snippets.
  const rendered = md.render('<<< ./main.ts', env);
  assert.ok(rendered.includes('utils/index.ts'));
  assert.ok(rendered.includes('value.ts'));
  assert.ok(rendered.includes('#file2'));
  const embedded = md.render('```ts\n![](./main.ts)\n```', {
    path: path.join(root, 'article.md'),
  });
  assert.ok(
    embedded.includes('utils/index.ts'),
    'fenced repository source references expose their imports',
  );
  assert.equal(
    env.includes.filter((file) => file.endsWith('value.ts')).length,
    1,
  );
  const group = md.render(
    '::: code-group\n```js [JavaScript]\nconst a = 1;\n```\n```ts [TypeScript]\nconst a: number = 1;\n```\n:::',
    {path: main},
  );
  assert.ok(group.includes('vp-code-group'));
  assert.ok(!group.includes('<CodeFileTabs'));
  const importedGroup = md.render(
    '::: code-group\n```ts [TypeScript]\nimport "./utils";\n```\n:::',
    {path: main},
  );
  assert.ok(importedGroup.includes('class="vp-block active"'), importedGroup);
  assert.ok(importedGroup.includes('utils/index.ts'));
  fs.writeFileSync(path.join(root, 'value.ts'), 'export const value = 99;');
  assert.ok(
    importedFiles(fs.readFileSync(main, 'utf8'), main, root)[1].source.includes(
      '99',
    ),
  );
} finally {
  fs.rmSync(root, {recursive: true, force: true});
}
console.log(
  'PASS: top code tabs, highlighting/line numbers, recursive local imports, cycles, extension/index resolution and source changes',
);
