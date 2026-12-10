import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCodeReferences} from './code-references.ts';
import {createMarkdownTransformer} from './markdown.ts';
import {createImageResolver} from './images.ts';
import {
  createMarkdownCache,
  fileSignature,
  type MarkdownRecord,
} from './markdown-cache.ts';
import type {GeneratedOutput} from './generated-files.ts';

// A synchronization owns one publication session, including recursive dependencies.
export function createArticlePublisher(
  root: string,
  destination: string,
  files: GeneratedOutput,
) {
  const references = createCodeReferences(root);
  const resolveImage = createImageResolver(root);
  const markdownCache = createMarkdownCache(
    path.join(root, 'site/.vitepress/cache/markdown.json'),
    (record) =>
      Object.entries(record.images || {}).every(
        ([file, signature]) => signature === resolveImage.signature(file),
      ),
  );
  const contexts: MarkdownRecord[] = [];
  const dependency = (file: string) =>
    contexts.forEach(
      (context) => (context.dependencies[file] = fileSignature(file)),
    );
  const resolveCode: typeof references.resolve = (...args) => {
    const result = references.resolve(...args);
    const key = args[1].split(path.sep).join('/');
    const code = references.entries[key];
    for (const file of code?.dependencies || [])
      dependency(path.join(root, file.path));
    if (code) contexts.forEach((context) => (context.codes[key] = code));
    return result;
  };
  const prepareMarkdown = createMarkdownTransformer({
    root,
    publicDirectory: path.join(root, 'site', 'public'),
    codeReference: resolveCode,
    dependency,
    publishMarkdown,
    optimizedImage(source, label, href) {
      contexts.forEach((context) => {
        context.images![source] = resolveImage.signature(source);
      });
      return resolveImage(source, label, href);
    },
  });
  function publishMarkdown(source: string) {
    contexts.forEach((context) => {
      if (!context.documents.includes(source)) context.documents.push(source);
    });
    const target = path.join(destination, path.relative(root, source));
    if (!files.reserve(target)) return;
    const cached = markdownCache.get(source);
    if (cached) {
      for (const file of Object.keys(cached.dependencies)) dependency(file);
      Object.assign(references.entries, cached.codes);
      contexts.forEach((context) => {
        Object.assign(context.codes, cached.codes);
        Object.assign(context.images!, cached.images);
      });
      files.write(target, Buffer.from(cached.content));
      cached.documents.forEach(publishMarkdown);
      return;
    }
    const record: MarkdownRecord = {
      signature: fileSignature(source),
      content: '',
      dependencies: {},
      documents: [],
      codes: {},
      images: {},
    };
    contexts.push(record);
    for (const name of [
      'sync.ts',
      'article-publisher.ts',
      '../shared/site-config.ts',
      'markdown.ts',
      'reference-resolver.ts',
      'images.ts',
      'paths.ts',
      'code-references.ts',
      'source-files.ts',
      'file-types.ts',
      '../shared/file-path.ts',
    ])
      dependency(fileURLToPath(new URL(name, import.meta.url)));
    try {
      record.content = prepareMarkdown(fs.readFileSync(source, 'utf8'), source);
    } finally {
      contexts.pop();
    }
    markdownCache.set(source, record);
    files.write(target, Buffer.from(record.content));
  }
  return {
    publish: publishMarkdown,
    references: references.entries,
    save: () => markdownCache.save(),
  };
}
