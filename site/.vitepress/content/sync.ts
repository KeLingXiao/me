import fs from 'node:fs';
import path from 'node:path';
import type {DefaultTheme} from 'vitepress';
import {collator, url} from './paths.ts';
import {createCodeReferences} from './code-references.ts';
import {createMarkdownTransformer} from './markdown.ts';
import {createGeneratedFiles} from './generated-files.ts';
import {createImageResolver} from './images.ts';
import {createAssetCopier} from './asset-copier.ts';
const excluded = new Set([
  '.github',
  '.pnpm-store',
  '.vscode',
  '.vsocde',
  '_template',
  'code',
  'site',
  'node_modules',
  'TASK.md',
]);

const asset =
  /\.(?:md|markdown|png|jpe?g|gif|svg|webp|avif|ico|pdf|mp4|webm|mp3|wav)$/i;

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
  const prepareMarkdown = createMarkdownTransformer({
    root,
    publicDirectory: path.join(root, 'site', 'public'),
    codeReference: references.resolve,
    publishMarkdown,
    optimizedImage: createImageResolver(root),
  });
  function publishMarkdown(source: string) {
    const target = path.join(destination, path.relative(root, source));
    if (!files.reserve(target)) return;
    files.write(
      target,
      Buffer.from(prepareMarkdown(fs.readFileSync(source, 'utf8'), source)),
    );
  }
  function scan(directory: string): DefaultTheme.SidebarItem[] {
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
        const children = scan(source);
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
        if (/\.(md|markdown)$/i.test(entry.name)) {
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
  return menu;
}
