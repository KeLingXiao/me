import type {DefaultTheme} from 'vitepress';
import {collator} from './paths.ts';
import {
  compareArticles,
  displayTitle,
  isOpening,
} from '../shared/article-order.ts';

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
      text: displayTitle(directory.split('/').at(-1) || '文章'),
      collapsed: false,
      items: entries.sort(compareArticles).map(({source, text, link}) => ({
        text: isOpening(source) ? '开篇词' : displayTitle(text),
        link,
      })),
    }));
}
