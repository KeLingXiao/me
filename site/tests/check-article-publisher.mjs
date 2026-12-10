import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createTestRepository} from './helpers/repository.mjs';
import {createGeneratedFiles} from '../.vitepress/content/generated-files.ts';
import {createArticlePublisher} from '../.vitepress/content/article-publisher.ts';

const {root, site, cleanup} = createTestRepository();
try {
  const code = path.join(root, 'topic/code');
  fs.mkdirSync(code, {recursive: true});
  const source = path.join(root, 'topic/article.md');
  const nested = path.join(code, 'guide.md');
  const example = path.join(code, 'example.ts');
  fs.writeFileSync(source, '[Guide](./code/guide.md)');
  fs.writeFileSync(nested, '[Cycle](./guide.md)\n[Example](./example.ts)');
  fs.writeFileSync(example, 'export const value = 1;');
  const destination = path.join(site, 'notes');
  const publish = () => {
    const files = createGeneratedFiles(destination);
    const session = createArticlePublisher(root, destination, files);
    session.publish(source);
    session.save();
    files.removeStale();
    return session;
  };
  assert.equal(
    publish().references['topic/code/example.ts'].source,
    'export const value = 1;',
  );
  const output = path.join(destination, 'topic/code/guide.md');
  const modified = fs.statSync(output).mtimeMs;
  assert.equal(
    publish().references['topic/code/example.ts'].source,
    'export const value = 1;',
  );
  assert.equal(fs.statSync(output).mtimeMs, modified);
  fs.writeFileSync(example, 'export const value = 222;');
  assert.equal(
    publish().references['topic/code/example.ts'].source,
    'export const value = 222;',
  );
  const records = JSON.parse(
    fs.readFileSync(path.join(site, '.vitepress/cache/markdown.json'), 'utf8'),
  );
  assert.ok(
    Object.keys(records[source].dependencies).some((file) =>
      file.endsWith('site-config.ts'),
    ),
  );
  fs.writeFileSync(source, '# No references');
  assert.deepEqual(publish().references, {});
  assert.equal(
    fs.existsSync(output),
    false,
    'unreferenced documents are retired',
  );
} finally {
  cleanup();
}
console.log(
  'PASS: publication sessions preserve recursive references, cache restoration, dependency invalidation and stale cleanup',
);
