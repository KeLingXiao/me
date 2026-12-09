import {withBase} from 'vitepress';
import {normalizePage} from '../shared/links';
import type {Preview} from './page-previews.data.mts';
import type {CodeSource} from '../shared/code-source';
const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  let task = cache.get(url);
  if (!task) {
    task = fetch(withBase(url)).then((response) => {
      if (!response.ok) throw new Error('资源加载失败');
      return response.json();
    });
    cache.set(url, task);
    task.catch(() => cache.delete(url));
    if (cache.size > 64) cache.delete(cache.keys().next().value!);
  }
  return task as Promise<T>;
}
export async function loadPreview(url: string) {
  const {data} = await import('./preview-index.data.mts');
  const file = Object.entries(data).find(
    ([key]) => normalizePage(key) === normalizePage(url),
  )?.[1];
  return file ? load<Preview>(file) : undefined;
}
export async function loadCode(key: string) {
  const {data} = await import('./code-sources.data.mts');
  const entry = data[key];
  return entry ? load<CodeSource>(entry.url) : undefined;
}
