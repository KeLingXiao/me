import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {syncRepository} from '../.vitepress/content/sync.ts';

const site = path.resolve(import.meta.dirname, '..');
const repository = path.dirname(site);
// 在独立临时源目录验证新增、修改、改名和删除；不操作用户文章。
const temporary = fs.mkdtempSync(path.join(repository, 'sync-check-'));
const first = path.join(temporary, 'first.md');
const second = path.join(temporary, 'second.md');
const generated = path.join(site, 'notes', path.basename(temporary));
const sync = () => syncRepository(repository);
try {
  fs.writeFileSync(first, '# First\n');
  await sync();
  assert.ok(fs.existsSync(path.join(generated, 'first.md')));
  fs.writeFileSync(first, '# Updated\n');
  await sync();
  assert.equal(
    fs.readFileSync(path.join(generated, 'first.md'), 'utf8'),
    '# Updated\n',
  );
  fs.renameSync(first, second);
  await sync();
  assert.ok(!fs.existsSync(path.join(generated, 'first.md')));
  assert.ok(fs.existsSync(path.join(generated, 'second.md')));
  fs.unlinkSync(second);
  await sync();
  assert.ok(!fs.existsSync(generated));
} finally {
  for (const filename of [first, second])
    if (fs.existsSync(filename)) fs.unlinkSync(filename);
  fs.rmdirSync(temporary);
}
console.log('PASS: 文章新增、修改、改名和删除同步');
