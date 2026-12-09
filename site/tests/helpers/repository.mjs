import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function createTestRepository() {
  const temporary = fs.realpathSync(os.tmpdir());
  const root = fs.mkdtempSync(path.join(temporary, 'site-test-'));
  const site = path.join(root, 'site');
  fs.mkdirSync(site);
  return {
    root,
    site,
    cleanup() {
      if (
        path.dirname(path.resolve(root)) !== temporary ||
        !path.basename(root).startsWith('site-test-')
      )
        throw new Error('Invalid test repository');
      fs.rmSync(root, {recursive: true, force: true});
    },
  };
}
