import previews from './page-previews.data.mts';
import {fileURLToPath} from 'node:url';
import {publishPayload} from '../content/payloads.ts';
export declare const data: Record<string, string>;
export default {
  ...previews,
  async load() {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    return Object.fromEntries(
      (await previews.load()).map((entry) => [
        entry.url,
        publishPayload(root, 'previews', entry),
      ]),
    );
  },
};
