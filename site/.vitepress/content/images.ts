import fs from 'node:fs';
import path from 'node:path';
const escape = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
export interface ImageEntry {
  file?: string;
  size: number;
  mtime: number;
  ctime: number;
  width: number;
  height: number;
  kind: 'image' | 'video' | 'gif';
  poster?: string;
  fallback?: string;
  variants?: {file: string; width: number}[];
}
export function createImageResolver(root: string) {
  let entries: Record<string, ImageEntry> = {};
  try {
    const manifest = JSON.parse(
      fs.readFileSync(
        path.join(root, 'site/.vitepress/cache/image-manifest.json'),
        'utf8',
      ),
    );
    entries = manifest.entries || {};
  } catch {}
  const asset = (file: string) => '/optimized-images/' + file;
  const resolve = (source: string, label = '', href = '') => {
    const entry =
      entries[path.relative(root, source).split(path.sep).join('/')];
    if (!entry || !fs.existsSync(source)) return null;
    const stat = fs.statSync(source);
    if (
      stat.size !== entry.size ||
      stat.mtimeMs !== entry.mtime ||
      stat.ctimeMs !== entry.ctime
    )
      return null;
    if (
      entry.file &&
      !fs.existsSync(
        path.join(root, 'site/public/optimized-images', entry.file),
      )
    )
      return null;
    const dimensions = `width="${entry.width}" height="${entry.height}"`;
    if (entry.kind === 'video')
      return `<AnimatedMedia src="/me${asset(entry.file!)}" poster="/me${asset(entry.poster!)}" fallback="/me${asset(entry.fallback!)}" alt="${escape(label)}" :width="${entry.width}" :height="${entry.height}" />`;
    if (entry.kind === 'gif')
      return `<a href="/me${asset(entry.fallback!)}" target="_blank" rel="noopener"><img src="${asset(entry.poster!)}" ${dimensions} alt="${escape(label || 'GIF 动画，点击查看')}" loading="lazy" decoding="async" /></a>`;
    const src = entry.file
      ? asset(entry.file)
      : href.startsWith('.') || href.startsWith('/')
        ? href
        : './' + href;
    const variants = entry.variants
      ?.map((item) => `${asset(item.file)} ${item.width}w`)
      .join(', ');
    return `<img src="${escape(src)}" ${variants ? `srcset="${variants}" sizes="(max-width: 767px) calc(100vw - 48px), 800px" ` : ''}${dimensions} alt="${escape(label)}" loading="lazy" decoding="async" />`;
  };
  return Object.assign(resolve, {
    signature(source: string) {
      return (
        JSON.stringify(
          entries[path.relative(root, source).split(path.sep).join('/')],
        ) || 'missing'
      );
    },
  });
}
