import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import type {CodeSource} from '../shared/links';
import {publishPayload} from '../content/payloads.ts';

export type CodeMetadata = Omit<CodeSource, 'source'> & {
  url: string;
  lines: number;
  snippet: string;
};
export declare const data: Record<string, CodeMetadata>;

export default {
  watch: ['../generated/code-references.json'],
  load(): Record<string, CodeMetadata> {
    const file = fileURLToPath(
      new URL('../generated/code-references.json', import.meta.url),
    );
    const entries: Record<string, CodeSource> = JSON.parse(
      fs.readFileSync(file, 'utf8'),
    );
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    return Object.fromEntries(
      Object.entries(entries).map(([key, entry]) => [
        key,
        {
          path: entry.path,
          name: entry.name,
          language: entry.language,
          url: publishPayload(root, 'code', entry),
          lines: entry.source.split('\n').length,
          snippet: entry.source
            .trim()
            .split('\n')
            .slice(0, 6)
            .join('\n')
            .slice(0, 600),
        },
      ]),
    );
  },
};
