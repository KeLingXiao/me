// Shared deployment values; safe to import in Node and the browser.
export interface SiteConfig {
  base: string;
  repository: string;
  branch: string;
}
export const siteConfig: SiteConfig = {
  base: '/me/',
  repository: 'https://github.com/Like-Su/me',
  branch: 'main',
};
export function withoutBase(path: string, base = siteConfig.base) {
  return path.startsWith(base) ? '/' + path.slice(base.length) : path;
}
