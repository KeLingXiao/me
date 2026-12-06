import fs from 'node:fs';
import path from 'node:path';
import type {createGeneratedFiles} from './generated-files.ts';
type Files = ReturnType<typeof createGeneratedFiles>;
function signature(file: string) {
  if (!fs.existsSync(file)) return '';
  const s = fs.statSync(file);
  return `${s.size}:${s.mtimeMs}:${s.ctimeMs}`;
}
// Cache only binary copies. Markdown is always reevaluated for changed links/code.
export function createAssetCopier(files: Files, cacheFile: string) {
  let previous: Record<string, string> = {};
  try {
    previous = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  } catch {}
  const current: Record<string, string> = {};
  const stats = {copied: 0, skipped: 0};
  return {
    stats,
    copy(source: string, target: string) {
      files.reserve(target);
      const key = JSON.stringify([source, target]);
      const sourceSignature = signature(source);
      const outputSignature = signature(target);
      if (
        outputSignature &&
        previous[key] === sourceSignature + '|' + outputSignature
      ) {
        current[key] = previous[key];
        stats.skipped++;
        return;
      }
      files.write(target, fs.readFileSync(source));
      current[key] = sourceSignature + '|' + signature(target);
      stats.copied++;
    },
    save() {
      const content = JSON.stringify(current);
      if (
        !fs.existsSync(cacheFile) ||
        fs.readFileSync(cacheFile, 'utf8') !== content
      ) {
        fs.mkdirSync(path.dirname(cacheFile), {recursive: true});
        fs.writeFileSync(cacheFile, content);
      }
    },
  };
}
