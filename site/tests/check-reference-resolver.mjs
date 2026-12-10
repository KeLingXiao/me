import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createTestRepository} from './helpers/repository.mjs';
import {createReferenceResolver} from '../.vitepress/content/reference-resolver.ts';
import {createMarkdownTransformer} from '../.vitepress/content/markdown.ts';
import {createCodeReferences} from '../.vitepress/content/code-references.ts';
import {withoutBase} from '../.vitepress/shared/site-config.ts';

const {root, site, cleanup} = createTestRepository();
try {
  const docs = path.join(root, 'docs');
  const source = path.join(docs, 'article.md');
  fs.mkdirSync(path.join(docs, 'code'), {recursive: true});
  fs.mkdirSync(path.join(docs, 'folder'));
  fs.mkdirSync(path.join(docs, 'empty'));
  fs.mkdirSync(path.join(site, 'public'));
  fs.writeFileSync(source, '# Article');
  fs.writeFileSync(path.join(docs, 'guide.md'), '# Guide');
  fs.writeFileSync(
    path.join(docs, 'code/example.ts'),
    'export const value = 42;',
  );
  fs.writeFileSync(path.join(docs, 'code/guide.md'), '# Code guide');
  fs.writeFileSync(path.join(docs, 'folder/README.md'), '# Folder');
  fs.writeFileSync(path.join(site, 'public/icon.svg'), '<svg/>');
  const published = [],
    dependencies = [];
  const options = {
    root,
    publicDirectory: path.join(site, 'public'),
    codeReference: createCodeReferences(root).resolve,
    publishMarkdown: (file) => published.push(file),
    dependency: (file) => dependencies.push(file),
    optimizedImage: (file) =>
      file.endsWith('optimized.png') ? '<img src="/optimized.png">' : null,
  };
  const resolve = createReferenceResolver(options);
  const reference = (href, image = false) =>
    resolve({href, image, label: '阅读', source});
  assert.equal(reference('https://example.com').kind, 'unchanged');
  assert.equal(reference('#heading').kind, 'unchanged');
  assert.equal(dependencies.length, 0);
  assert.equal(reference('./missing.md').kind, 'text');
  assert.equal(reference('./url').suffix, '待补充');
  assert.equal(
    reference('./optimized.png', true).kind,
    'html',
    'image optimization wins before generic file handling',
  );
  assert.equal(reference('../site/public/icon.svg', true).href, '/icon.svg');
  assert.equal(reference('./folder').href, '/notes/docs/folder/README');
  assert.ok(reference('./empty').href.endsWith('/tree/main/docs/empty'));
  assert.equal(
    reference('./code/guide.md#part').href,
    '/notes/docs/code/guide#part',
  );
  assert.equal(published.length, 1);
  const code = reference('./code/example.ts?run=0#value');
  assert.equal(
    new URL(code.href, 'https://site.invalid').searchParams.get('code'),
    'docs/code/example.ts',
  );
  assert.ok(dependencies.includes(path.join(docs, 'code/example.ts')));

  const render = createMarkdownTransformer(options);
  for (const base of ['/', '/lab/', '/nested/lab/']) {
    const deployment = {
      base,
      repository: 'https://github.com/example/docs',
      branch: 'docs',
    };
    const custom = createMarkdownTransformer({...options, deployment});
    assert.ok(
      custom('<a href="./guide.md?view=1#part">Guide</a>', source).includes(
        `${base}notes/docs/guide.html?view=1#part`,
      ),
    );
    const resolveCustom = createReferenceResolver({...options, deployment});
    assert.equal(
      resolveCustom({href: './empty', source, image: false, label: 'Empty'})
        .href,
      'https://github.com/example/docs/tree/docs/docs/empty',
    );
    assert.equal(
      resolveCustom({
        href: './code/missing.ts',
        source,
        image: false,
        label: 'Code',
      }).href,
      'https://github.com/example/docs/blob/docs/docs/code/missing.ts',
    );
    assert.equal(
      withoutBase(`${base}notes/example.html`, base),
      '/notes/example.html',
    );
  }
  assert.equal(
    withoutBase('/laboratory/notes/example', '/lab/'),
    '/laboratory/notes/example',
  );
  const markdown = render('[阅读](./code/example.ts?run=0#value)', source);
  assert.ok(
    render('![](./code/example.ts)', source).startsWith('[example.ts]('),
    'source references must become links rather than image assets',
  );
  const html = render(
    '<a class="existing" href="./code/example.ts?run=0#value" target="_blank"><strong>阅读</strong></a>',
    source,
  );
  const mdTarget = new URL(
    markdown.match(/\]\((.*?)\)/)[1],
    'https://site.invalid',
  );
  const htmlTarget = new URL(
    html.match(/href="(.*?)"/)[1].replace(/&amp;/g, '&'),
    'https://site.invalid',
  );
  assert.equal(htmlTarget.pathname, '/me' + mdTarget.pathname, html);
  assert.equal(
    htmlTarget.searchParams.toString(),
    mdTarget.searchParams.toString(),
  );
  assert.ok(html.includes('class="existing vp-raw"'));
  assert.equal(
    (html.match(/\bclass=/g) || []).length,
    1,
    'code attributes merge with existing attributes',
  );
  assert.ok(html.includes('target="_blank"'));
  assert.ok(html.includes('<strong>阅读</strong>'));
  assert.ok(html.includes('data-code-source="docs/code/example.ts"'));
  assert.ok(
    render('<a href="./guide.md?view=1#part">Guide</a>', source).includes(
      '/me/notes/docs/guide.html?view=1#part',
    ),
  );
  assert.equal(render('[阅读](./missing.md)', source), '阅读（链接待补充）');
  assert.equal(
    render('<a href="./missing.md">阅读</a>', source),
    '<span>阅读（链接待补充）</span>',
  );
  const literal = '```md\n[阅读](./missing.md)\n```';
  assert.equal(render(literal, source), literal);
} finally {
  cleanup();
}
console.log(
  'PASS: ordered reference rules, shared Markdown/HTML resolution, code metadata, attributes and literal fences',
);
