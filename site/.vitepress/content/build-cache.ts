import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gitRevision} from './git-history.ts';
const shared = new Map<string, Promise<unknown>>();
export async function cachedBuild<T>(
  root: string,
  name: string,
  version: string,
  load: () => Promise<T>,
): Promise<T> {
  const hash = createHash('sha256').update(version).update(gitRevision(root));
  function scan(dir: string) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs
      .readdirSync(dir, {withFileTypes: true})
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isSymbolicLink()) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['cache', 'dist', 'generated', '.temp'].includes(entry.name))
          scan(file);
      } else if (/\.(md|mts|ts|js|vue)$/.test(entry.name)) {
        const s = fs.statSync(file);
        hash.update(file + ':' + s.size + ':' + s.mtimeMs + ':' + s.ctimeMs);
      }
    }
  }
  scan(path.join(root, 'site/notes'));
  scan(path.join(root, 'site/.vitepress'));
  const key = hash.digest('hex');
  const identity = root + name;
  const file = path.join(root, 'site/.vitepress/cache', name + '.json');
  const active = shared.get(identity + key);
  if (active) return active as Promise<T>;
  const promise = (async () => {
    try {
      const cache = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (cache.key === key) return cache.data as T;
    } catch {}
    const data = await load();
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, JSON.stringify({key, data}));
    return data;
  })();
  for (const stored of shared.keys())
    if (stored.startsWith(identity)) shared.delete(stored);
  shared.set(identity + key, promise);
  try {
    return await promise;
  } catch (error) {
    shared.delete(identity + key);
    throw error;
  }
}
