import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../.vitepress/dist');
let checked = 0;
function check(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    if (entry.isSymbolicLink()) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) check(file);
    else {
      if (entry.name.endsWith('.map'))
        throw new Error(`Source map in production: ${file}`);
      if (!/\.(js|css|html)$/.test(entry.name)) continue;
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
