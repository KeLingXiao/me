// Retire only generated payloads absent from every emitted browser chunk.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../.vitepress/dist');
const referenced = new Set();
function scan(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    if (entry.isSymbolicLink()) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'data') scan(file);
    } else if (/\.(js|html)$/.test(entry.name))
      for (const match of fs
        .readFileSync(file, 'utf8')
        .matchAll(/\/data\/(?:previews|code)\/[a-f0-9]{24}\.json/g))
        referenced.add(match[0]);
  }
}
scan(root);
let removed = 0;
if (referenced.size)
  for (const kind of ['previews', 'code']) {
    const directory = path.join(root, 'data', kind);
    if (!fs.existsSync(directory)) continue;
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      if (!entry.isFile() || !/^[a-f0-9]{24}\.json$/.test(entry.name)) continue;
      if (!referenced.has('/data/' + kind + '/' + entry.name)) {
        fs.unlinkSync(path.join(directory, entry.name));
        removed++;
      }
    }
  }
console.log(`Payload cleanup: ${removed} obsolete files removed`);
