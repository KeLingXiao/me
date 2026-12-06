export interface CodeSource {
  path: string;
  name: string;
  language: string;
  source: string;
}

export function normalizePage(path: string) {
  try {
    return (
      decodeURIComponent(path)
        .replace(/(?:\/index)?\.html$/, '')
        .replace(/\/$/, '') || '/'
    );
  } catch {
    return path;
  }
}

export function codeReferenceFromUrl(url: URL, base: string) {
  const isCode = (value: string) =>
    !value.startsWith('/') &&
    !value.includes('\\') &&
    !value.split('/').includes('..') &&
    value.split('/').includes('code');
  const source = url.searchParams.get('code');
  if (source && isCode(source)) return source;
  if (url.pathname.startsWith(base)) {
    try {
      const relative = decodeURIComponent(
        url.pathname.slice(base.length),
      ).replace(/\.source\.html$/, '');
      return isCode(relative) ? relative : null;
    } catch {
      return null;
    }
  }
  return null;
}
