import assert from 'node:assert/strict';
import {fileName, toPosixPath} from '../.vitepress/shared/file-path.ts';
import {
  isContentFile,
  sourceExtensions,
} from '../.vitepress/content/file-types.ts';
import {useCodeFiles} from '../.vitepress/theme/features/code/use-code-files.ts';
import {copyText} from '../.vitepress/theme/clipboard.ts';

assert.equal(fileName('../env.ts'), 'env.ts');
assert.equal(fileName('C:\\project\\env.ts'), 'env.ts');
assert.equal(toPosixPath('code\\env.ts'), 'code/env.ts');
for (const extension of sourceExtensions)
  assert.ok(isContentFile('example' + extension));
const session = useCodeFiles();
const main = {
  path: 'code/main.ts',
  name: 'main.ts',
  language: 'ts',
  source: 'main',
  dependencies: [
    {path: 'code/a/util.ts', name: 'util.ts', language: 'ts', source: 'first'},
    {path: 'code/b/util.ts', name: 'util.ts', language: 'ts', source: 'second'},
  ],
};
session.openFiles(main);
session.draft.value = 'edited main';
session.selectFile(1);
session.draft.value = 'edited first';
session.selectFile(2);
assert.equal(session.draft.value, 'second');
session.selectFile(1);
assert.equal(
  session.draft.value,
  'edited first',
  'same-name files retain distinct drafts',
);
session.resetFile();
assert.equal(session.draft.value, 'first');
session.selectFile(0);
assert.equal(session.draft.value, 'edited main');
session.selectFile(999);
assert.equal(session.activeFile.value, 0);
session.openFiles({...main, source: 'reloaded'});
assert.equal(session.draft.value, 'edited main', 'reopening preserves edits');
session.resetFile();
assert.equal(session.draft.value, 'reloaded', 'reset uses the latest example');
session.openFiles(main);
assert.equal(session.draft.value, 'main', 'reset also removes the saved draft');
session.draft.value = '';
session.entry.value = undefined; // The panel clears the old entry while fetching.
session.openFiles(main);
assert.equal(session.draft.value, '', 'empty drafts survive panel loading');
session.openFiles({...main, path: 'code/other.ts', source: 'other'});
session.openFiles(main);
assert.equal(
  session.draft.value,
  '',
  'opening another source retains earlier drafts',
);
const freshSession = useCodeFiles();
freshSession.openFiles(main);
assert.equal(
  freshSession.draft.value,
  'main',
  'new page sessions start from source',
);

const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
try {
  let copied;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      clipboard: {
        writeText: async (text) => {
          copied = text;
        },
      },
    },
  });
  assert.equal(await copyText('example'), true);
  assert.equal(copied, 'example');
  navigator.clipboard.writeText = async () => {
    throw new Error('disabled');
  };
  assert.equal(await copyText('example'), false);
} finally {
  if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
  else delete globalThis.navigator;
}
console.log(
  'PASS: shared file names, supported files, isolated code drafts and clipboard fallback',
);
