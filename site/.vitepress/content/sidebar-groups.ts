import type {DefaultTheme} from 'vitepress';
import {collator} from './paths.ts';

export interface SidebarArticle {
  text: string;
  link: string;
  source: string;
}
export const hiddenMenuDirectories = new Set([
  'code',
  'assets',
  'reference',
  'images',
]);
export function visibleInMenu(source: string) {
  return !source
    .split('/')
    .slice(0, -1)
    .some((part) => hiddenMenuDirectories.has(part.toLowerCase()));
}
function compareArticles(a: SidebarArticle, b: SidebarArticle) {
  const left = a.source.split('/').at(-1)!,
    right = b.source.split('/').at(-1)!;
  const numbered = (name: string) => name.match(/^(\d+)[.、_\s-]/)?.[1];
  const first = numbered(left),
    second = numbered(right);
  if (first !== undefined && second !== undefined)
    return Number(first) - Number(second) || collator.compare(left, right);
  if (first !== undefined) return -1;
  if (second !== undefined) return 1;
  return collator.compare(left, right);
}
export function groupSidebarArticles(
  articles: SidebarArticle[],
): DefaultTheme.SidebarItem[] {
  const groups = new Map<string, SidebarArticle[]>();
  for (const article of articles) {
    if (!visibleInMenu(article.source)) continue;
    const directory = article.source.split('/').slice(0, -1).join('/');
    const group = groups.get(directory) || [];
    group.push(article);
    groups.set(directory, group);
  }
  return [...groups]
    .sort(([a], [b]) => collator.compare(a, b))
    .map(([directory, entries]) => ({
      text: directory.split('/').at(-1) || '文章',
      collapsed: false,
      items: entries.sort(compareArticles).map(({source, text, link}) => ({
        text: /(?:^|\/)readme$/i.test(source) ? '概览' : text,
        link,
      })),
    }));
}
