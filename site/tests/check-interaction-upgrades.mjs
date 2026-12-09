import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createTasks} from '../.vitepress/theme/worker-client.ts';
import {findOffset} from '../.vitepress/theme/features/reader/search-index.ts';
import {
  createMarkdownCache,
  fileSignature,
} from '../.vitepress/content/markdown-cache.ts';
import {createImageResolver} from '../.vitepress/content/images.ts';
import {
  prepareImages,
  writeChanged,
} from '../.vitepress/content/media/image-pipeline.mjs';
import sharp from 'sharp';

const workers = [];
const tasks = createTasks(() => {
  const worker = {
    postMessage(data) {
      worker.last = data;
    },
    terminate() {
      worker.terminated = true;
    },
  };
  workers.push(worker);
  return worker;
}, 5);
const controller = new AbortController();
const old = tasks('stale', controller.signal);
controller.abort();
await assert.rejects(old, {name: 'AbortError'});
const latest = tasks('latest');
const current = workers.at(-1);
current.onmessage({data: {id: current.last.id - 1, result: 'stale'}});
current.onmessage({data: {id: current.last.id, result: 'latest'}});
assert.equal(await latest, 'latest');
await new Promise((resolve) => setTimeout(resolve, 10));
assert.equal(current.terminated, true);
const failed = tasks('error');
const broken = workers.at(-1);
broken.onerror();
await assert.rejects(failed, /unavailable/);
const recovered = tasks('recovered');
const replacement = workers.at(-1);
broken.onerror();
broken.onmessage({data: {id: replacement.last.id, result: 'outdated'}});
replacement.onmessage({data: {id: replacement.last.id, result: 'recovered'}});
assert.equal(await recovered, 'recovered');
assert.notEqual(replacement.terminated, true);
await new Promise((resolve) => setTimeout(resolve, 10));
const cloneWorker = {
  postMessage() {
    throw new DOMException('Cannot clone input', 'DataCloneError');
  },
  terminate() {
    this.terminated = true;
  },
};
const cloning = createTasks(() => cloneWorker, 5);
await assert.rejects(
  cloning(() => {}),
  {name: 'DataCloneError'},
);
await new Promise((resolve) => setTimeout(resolve, 10));
assert.equal(cloneWorker.terminated, true, 'failed requests must retire');
const offsets = [
  {start: 0, end: 3},
  {start: 3, end: 7},
  {start: 7, end: 10},
];
assert.equal(findOffset(offsets, 3), offsets[1]);
assert.equal(findOffset(offsets, 3, true), offsets[0]);
assert.equal(findOffset(offsets, 10), undefined);
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-lab-upgrades-'));
try {
  const source = path.join(root, 'article.md'),
    dependency = path.join(root, 'referenced.ts'),
    cacheFile = path.join(root, 'cache.json');
  fs.writeFileSync(source, 'article');
  fs.writeFileSync(dependency, 'first');
  const cache = createMarkdownCache(cacheFile);
  cache.set(source, {
    signature: fileSignature(source),
    content: 'converted',
    dependencies: {[dependency]: fileSignature(dependency)},
    documents: [],
    codes: {},
  });
  cache.save();
  assert.equal(createMarkdownCache(cacheFile).get(source).content, 'converted');
  fs.writeFileSync(dependency, 'changed source');
  assert.equal(createMarkdownCache(cacheFile).get(source), undefined);
  const site = path.join(root, 'site');
  fs.mkdirSync(path.join(root, 'topic'), {recursive: true});
  const image = path.join(root, 'topic/small.png');
  await sharp({create: {width: 40, height: 20, channels: 3, background: 'red'}})
    .png()
    .toFile(image);
  const first = await prepareImages({
    root,
    site,
    ffmpeg: 'missing-encoder-for-test',
  });
  assert.equal(first.entries['topic/small.png'].negative, true);
  const second = await prepareImages({
    root,
    site,
    ffmpeg: 'missing-encoder-for-test',
  });
  assert.equal(second.hits, 1, 'unprofitable images must be cached');
  assert.equal(second.encoded, 0);
  const resolve = createImageResolver(root);
  const html = resolve(image, 'image', 'small.png');
  assert.ok(html.includes('width="40"'));
  assert.ok(html.includes('height="20"'));
  assert.ok(html.includes('loading="lazy"'));
  assert.ok(html.includes('src="./small.png"'));
  const output = path.join(root, 'identical.bin');
  await writeChanged(output, Buffer.from('same'));
  const time = fs.statSync(output).mtimeMs;
  assert.equal(await writeChanged(output, Buffer.from('same')), false);
  assert.equal(fs.statSync(output).mtimeMs, time);
  const manifest = path.join(site, '.vitepress/cache/image-manifest.json');
  const stored = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const imageCacheFile = path.join(root, 'image-dependencies.json');
  const imageCache = createMarkdownCache(imageCacheFile);
  const record = {
    signature: fileSignature(source),
    content: 'with image',
    dependencies: {},
    documents: [],
    codes: {},
    images: {[image]: resolve.signature(image)},
  };
  imageCache.set(source, record);
  imageCache.set(dependency, {
    ...record,
    signature: fileSignature(dependency),
    images: {},
  });
  imageCache.save();
  const cachedImages = () => {
    const resolver = createImageResolver(root);
    return createMarkdownCache(imageCacheFile, (record) =>
      Object.entries(record.images).every(
        ([file, signature]) => resolver.signature(file) === signature,
      ),
    );
  };
  stored.entries['topic/unrelated.png'] = {width: 10, height: 10};
  fs.writeFileSync(manifest, JSON.stringify(stored));
  assert.ok(cachedImages().get(source), 'unrelated images must retain cache');
  stored.entries['topic/small.png'].width++;
  fs.writeFileSync(manifest, JSON.stringify(stored));
  assert.equal(cachedImages().get(source), undefined);
  assert.ok(cachedImages().get(dependency), 'only image dependents invalidate');
  stored.version = 'old-version';
  fs.writeFileSync(manifest, JSON.stringify(stored));
  assert.equal(
    (await prepareImages({root, site, ffmpeg: 'missing-encoder-for-test'}))
      .hits,
    0,
  );
} finally {
  const expected = path.resolve(os.tmpdir()) + path.sep + 'cs-lab-upgrades-';
  if (!path.resolve(root).startsWith(expected))
    throw new Error('Invalid fixture directory');
  fs.rmSync(root, {recursive: true, force: true});
}
console.log(
  'PASS: worker cancellation/errors/retirement, text offset boundaries, dependency invalidation, image cache versions/dimensions and no-op writes',
);
