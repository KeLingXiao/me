import {withBase} from 'vitepress';
import {normalizePage} from '../shared/links';
import type {Preview} from './page-previews.data.mts';
import type {CodeSource} from '../shared/code-source';
import {createPayloadCache} from './payload-cache';
const load = createPayloadCache((url, options) =>
  fetch(withBase(String(url)), options),
);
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
