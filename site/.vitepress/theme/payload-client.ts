import {withBase} from 'vitepress';
import {getPathLookup} from './article-index';
import type {Preview} from './page-previews.data.mts';
import type {CodeSource} from '../shared/code-source';
import {createPayloadCache} from './payload-cache';
const load = createPayloadCache((url, options) =>
  fetch(withBase(String(url)), options),
);
export async function loadPreview(url: string) {
  const {data} = await import('./preview-index.data.mts');
  const file = getPathLookup(data)(url);
  return file ? load<Preview>(file) : undefined;
}
export async function loadCode(key: string) {
  const {data} = await import('./code-sources.data.mts');
  const entry = data[key];
  return entry ? load<CodeSource>(entry.url) : undefined;
}
