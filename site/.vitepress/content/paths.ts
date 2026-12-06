import path from 'node:path';
// Repository path classification and public note URL rules.
export const collator = new Intl.Collator('zh-CN', {numeric: true});
export function isCodePath(relative: string) {
  const parts = relative.split(path.sep);
  return (
    !path.isAbsolute(relative) &&
    !parts.includes('..') &&
    parts.includes('code')
  );
}

export function url(relative: string) {
  if (relative === 'README.md') return '/';
  return (
    '/notes/' +
    relative
      .split(path.sep)
      .map(encodeURIComponent)
      .join('/')
      .replace(/\.(md|markdown)$/i, '')
  );
}
