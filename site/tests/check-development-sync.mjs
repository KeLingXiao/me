import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {watchRepository} from '../.vitepress/plugins/watch-repository.ts';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-lab-hmr-'));
const watcher = new EventEmitter();
const httpServer = new EventEmitter();
const errors = [];
watcher.add = () => {};
const sleep = () => new Promise((resolve) => setTimeout(resolve, 350));
try {
  const site = path.join(root, 'site');
  fs.mkdirSync(path.join(site, '.vitepress'), {recursive: true});
  const config = path.join(site, '.vitepress/config.mts');
  fs.writeFileSync(config, 'export default {}');
  const source = path.join(root, 'article.md');
  fs.writeFileSync(source, '# First\n');
  watchRepository(root).configureServer({
    watcher,
    httpServer,
    config: {logger: {error: (error) => errors.push(error)}},
  });
  const initial = fs.statSync(config).mtimeMs;
  fs.writeFileSync(source, '# Updated\n');
  watcher.emit('all', 'change', source);
  await sleep();
  assert.equal(
    fs.readFileSync(path.join(site, 'notes/article.md'), 'utf8'),
    '# Updated\n',
  );
  assert.equal(
    fs.statSync(config).mtimeMs,
    initial,
    'body edits must not reload configuration',
  );
  fs.writeFileSync(path.join(root, 'new-article.md'), '# New\n');
  await sleep();
  assert.ok(
    fs.existsSync(path.join(site, 'notes/new-article.md')),
    'new root articles must be discovered',
  );
  assert.notEqual(
    fs.statSync(config).mtimeMs,
    initial,
    'navigation changes must reload configuration',
  );
  assert.deepEqual(errors, []);
} finally {
  httpServer.emit('close');
  if (
    !path
      .resolve(root)
      .startsWith(path.resolve(os.tmpdir()) + path.sep + 'cs-lab-hmr-')
  )
    throw new Error('Invalid fixture');
  fs.rmSync(root, {recursive: true, force: true});
}
console.log(
  'PASS: article HMR, new content discovery, structural reloads and watcher disposal',
);
