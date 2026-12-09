import fs from 'node:fs';
import path from 'node:path';
import type {DefaultTheme} from 'vitepress';
import {collator, url} from './paths.ts';
import {createCodeReferences} from './code-references.ts';
import {createMarkdownTransformer} from './markdown.ts';
import {createGeneratedFiles} from './generated-files.ts';
import {createImageResolver} from './images.ts';
import {createAssetCopier} from './asset-copier.ts';
import {
  createMarkdownCache,
  fileSignature,
  type MarkdownRecord,
} from './markdown-cache.ts';
import {fileURLToPath} from 'node:url';
import {hiddenMenuDirectories} from './sidebar-groups.ts';
import {assetPattern as asset} from './file-types.ts';
const excluded = new Set([
  '.github',
  '.pnpm-store',
  '.vscode',
  '.vsocde',
  '_template',
  'site',
  'node_modules',
  'TASK.md',
]);

const cleanTitle = (name: string) => name.replace(/^\d+[.、_\s-]*/, '');
// Scans source content, builds navigation and coordinates the output services.
export function syncRepository(root: string) {
  const destination = path.join(root, 'site', 'notes');
  const files = createGeneratedFiles(destination);
  const assets = createAssetCopier(
    files,
    path.join(root, 'site/.vitepress/cache/asset-copies.json'),
  );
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
    record.content = prepareMarkdown(fs.readFileSync(source, 'utf8'), source);
    contexts.pop();
    markdownCache.set(source, record);
    files.write(target, Buffer.from(record.content));
  }
  function scan(directory: string, visible = true): DefaultTheme.SidebarItem[] {
    const entries = fs
      .readdirSync(directory, {withFileTypes: true})
      .filter(
        (entry) =>
          !entry.name.startsWith('.') &&
          !excluded.has(entry.name) &&
          !entry.isSymbolicLink(),
      )
      .sort((a, b) => collator.compare(a.name, b.name));
    const items: DefaultTheme.SidebarItem[] = [];
    for (const entry of entries) {
      const source = path.join(directory, entry.name);
      const relative = path.relative(root, source);
      if (entry.isDirectory()) {
        const children = scan(
          source,
          visible && !hiddenMenuDirectories.has(entry.name.toLowerCase()),
        );
        if (children.length) {
          const overview = children.find((child) => child.text === '概览');
          const remaining = children.filter((child) => child !== overview);
          items.push({
            text: cleanTitle(entry.name),
            ...(overview ? {link: overview.link} : {}),
            ...(remaining.length ? {collapsed: true, items: remaining} : {}),
          });
        }
      } else if (asset.test(entry.name)) {
        const target = path.join(destination, relative);
        if (/\.(md|markdown)$/i.test(entry.name)) publishMarkdown(source);
        else assets.copy(source, target);
        if (visible && /\.(md|markdown)$/i.test(entry.name)) {
          const stem = entry.name.replace(/\.(md|markdown)$/i, '');
          items.push({
            text: /^readme$/i.test(stem) ? '概览' : cleanTitle(stem),
            link: url(relative),
          });
        }
      }
    }
    return items;
  }

  const menu = scan(root);
  const manifest = path.join(
    root,
    'site',
    '.vitepress',
    'generated',
    'code-references.json',
  );
  fs.mkdirSync(path.dirname(manifest), {recursive: true});
  const content = JSON.stringify(references.entries);
  if (!fs.existsSync(manifest) || fs.readFileSync(manifest, 'utf8') !== content)
    fs.writeFileSync(manifest, content);
  files.removeStale();
  assets.save();
  markdownCache.save();
  return menu;
}
