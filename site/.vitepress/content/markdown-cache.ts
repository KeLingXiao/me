import fs from 'node:fs';
import path from 'node:path';
import type {CodeSource} from '../shared/code-source.ts';
export function fileSignature(file: string) {
  try {
    const s = fs.statSync(file);
    return `${s.size}:${s.mtimeMs}:${s.ctimeMs}`;
  } catch {
    return 'missing';
  }
}
export interface MarkdownRecord {
  signature: string;
  content: string;
  dependencies: Record<string, string>;
  documents: string[];
  codes: Record<string, CodeSource>;
  images?: Record<string, string>;
}
export function createMarkdownCache(
  file: string,
  validate: (record: MarkdownRecord) => boolean = () => true,
) {
  let previous: Record<string, MarkdownRecord> = {};
  try {
    previous = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  const current: typeof previous = {};
  return {
    get(source: string) {
      const entry = previous[source];
      if (
        !entry ||
        entry.signature !== fileSignature(source) ||
        Object.values(entry.codes).some(
          (code) => !Array.isArray(code.dependencies),
        ) ||
        !Object.entries(entry.dependencies).every(
          ([file, signature]) => signature === fileSignature(file),
        ) ||
        !validate(entry)
      )
        return undefined;
      current[source] = entry;
      return entry;
    },
    set(source: string, entry: MarkdownRecord) {
      current[source] = entry;
    },
    save() {
      const text = JSON.stringify(current);
      if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) {
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, text);
      }
    },
  };
}
