import fs from 'node:fs';
import path from 'node:path';

export interface GeneratedOutput {
  reserve(file: string): boolean;
  write(file: string, content: Buffer): void;
}

// Owns only the generated notes tree; never follows links or deletes source files.
export function createGeneratedFiles(destination: string) {
  const root = path.resolve(destination);
  const generated = new Set<string>();
  function validate(file: string) {
    const target = path.resolve(file);
    if (!target.startsWith(root + path.sep))
      throw new Error('Outside notes tree');
    return target;
  }
  function clean(directory: string) {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const target = validate(path.join(directory, entry.name));
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        clean(target);
        if (!fs.readdirSync(target).length) fs.rmdirSync(target);
      } else if (!generated.has(target)) fs.unlinkSync(target);
    }
  }
  return {
    reserve(file: string) {
      const target = validate(file);
      if (generated.has(target)) return false;
      generated.add(target);
      return true;
    },
    write(file: string, content: Buffer) {
      const target = validate(file);
      generated.add(target);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      if (!fs.existsSync(target) || !content.equals(fs.readFileSync(target))) {
        fs.writeFileSync(target, content);
      }
    },
    removeStale() {
      clean(root);
    },
  };
}
