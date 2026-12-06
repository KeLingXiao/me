import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
export function gitRevision(root: string) {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'unversioned';
  }
}
export function cachedGitLog(root: string, args: string[]) {
  const revision = gitRevision(root);
  const key = createHash('sha256')
    .update(revision + JSON.stringify(args))
    .digest('hex');
  const file = path.join(root, 'site/.vitepress/cache/git', key + '.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as string;
  } catch {}
  const text = execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (revision !== 'unversioned') {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, JSON.stringify(text));
  }
  return text;
}
