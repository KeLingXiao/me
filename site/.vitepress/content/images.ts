import fs from 'node:fs';
import path from 'node:path';

export function createImageResolver(root: string) {
  const file = path.join(root, 'site/.vitepress/cache/image-manifest.json');
  let manifest: Record<
    string,
    {file: string; size: number; mtime: number; ctime: number}
  > = {};
  try {
    manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  return (source: string) => {
    const key = path.relative(root, source).split(path.sep).join('/');
    const image = manifest[key];
    if (!image || !fs.existsSync(source)) return null;
    const stat = fs.statSync(source);
    if (
      stat.size !== image.size ||
      stat.mtimeMs !== image.mtime ||
      stat.ctimeMs !== image.ctime ||
      !fs.existsSync(
        path.join(root, 'site/public/optimized-images', image.file),
      )
    )
      return null;
    return '/optimized-images/' + image.file;
  };
}
