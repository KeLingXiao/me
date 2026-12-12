import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../.vitepress/dist');
let checked = 0;
const sizes = {js: 0, chunks: 0, css: 0};
const limits = {js: 14 * 1024 * 1024, chunks: 8 * 1024 * 1024, css: 256 * 1024};
const large = [];

function check(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    if (entry.isSymbolicLink()) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) check(file);
    else {
      if (entry.name.endsWith('.map'))
        throw new Error(`Source map in production: ${file}`);
      if (!/\.(js|css|html)$/.test(entry.name)) continue;
      const ext = path.extname(file).slice(1);
      if (ext === 'js' || ext === 'css') {
        const bytes = fs.statSync(file).size;
        const category =
          ext === 'js' &&
          path.relative(root, file).split(path.sep).includes('chunks')
            ? 'chunks'
            : ext;
        sizes[category] += bytes;
        const cap = entry.name.startsWith('compile.worker-')
          ? 4 * 1024 * 1024
          : entry.name.startsWith('highlight.worker-')
            ? 220 * 1024
            : 2 * 1024 * 1024;
        if (bytes > cap)
          large.push(path.relative(root, file) + ' ' + bytes + ' > ' + cap);
      }
      const content = fs.readFileSync(file, 'utf8');
      if (
        /^\s*\/\/[#@]\s*sourceMappingURL\s*=/m.test(content) ||
        /\/\*#\s*sourceMappingURL\s*=[\s\S]*?\*\/\s*$/.test(content)
      )
        throw new Error(`Source map directive in production: ${file}`);
      if (entry.name.endsWith('.html') && content.includes('/@vite/client'))
        throw new Error(`Development client in production: ${file}`);
      checked++;
    }
  }
}
check(root);
console.log(
  `PASS: ${checked} production assets checked; no source maps or development client`,
);

for (const [ext, size] of Object.entries(sizes)) {
  console.log(ext + ' production bytes: ' + size + ' / ' + limits[ext]);
  if (size > limits[ext])
    large.push(ext + ' total ' + size + ' > ' + limits[ext]);
}
if (large.length) throw new Error('Asset budget exceeded: ' + large.join(', '));
