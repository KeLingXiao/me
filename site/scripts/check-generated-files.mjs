import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createGeneratedFiles} from '../.vitepress/content/generated-files.ts';

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-lab-generated-'));
const destination = path.join(temporary, 'notes');
const kept = path.join(destination, 'article.md');
const stale = path.join(destination, 'old', 'article.md');
const outside = path.join(temporary, 'source.md');
try {
  fs.writeFileSync(outside, 'original');
  const previous = createGeneratedFiles(destination);
  previous.write(stale, Buffer.from('obsolete'));
  previous.write(kept, Buffer.from('current'));
  const modified = fs.statSync(kept).mtimeMs;
  const current = createGeneratedFiles(destination);
  assert.equal(current.reserve(kept), true);
  assert.equal(
    current.reserve(kept),
    false,
    'recursive references publish once',
  );
  current.write(kept, Buffer.from('current'));
  assert.equal(
    fs.statSync(kept).mtimeMs,
    modified,
    'unchanged files avoid rebuilds',
  );
  assert.throws(
    () => current.write(outside, Buffer.from('changed')),
    /Outside notes tree/,
  );
  current.removeStale();
  assert.equal(fs.existsSync(stale), false);
  assert.equal(fs.existsSync(path.dirname(stale)), false);
  assert.equal(fs.readFileSync(kept, 'utf8'), 'current');
  assert.equal(fs.readFileSync(outside, 'utf8'), 'original');
} finally {
  for (const file of [kept, stale, outside]) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  for (const directory of [path.dirname(stale), destination, temporary]) {
    if (fs.existsSync(directory)) fs.rmdirSync(directory);
  }
}
console.log(
  'PASS: output boundaries, stale cleanup, unchanged files and reference cycles',
);
