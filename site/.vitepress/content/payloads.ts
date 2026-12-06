import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function publishPayload(root: string, kind: string, value: unknown) {
  const content = JSON.stringify(value);
  const name =
    createHash('sha256').update(content).digest('hex').slice(0, 24) + '.json';
  const file = path.join(root, 'site/public/data', kind, name);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  if (!fs.existsSync(file)) fs.writeFileSync(file, content);
  return '/data/' + kind + '/' + name;
}
