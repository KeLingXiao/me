import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {syncRepository} from '../.vitepress/content/sync.ts';
import {groupSidebarArticles} from '../.vitepress/content/sidebar-groups.ts';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-sidebar-'));
try {
  for (const file of [
    'vue/README.md',
    'vue/1.First.md',
    'vue/10.Tenth.md',
    'vue/2.Second.md',
    'vue/Zebra.md',
    'vue/Alpha.md',
    'react/README.md',
    '工程化/README.md',
    'vue/code/Example.md',
    'vue/assets/Notes.md',
    'vue/reference/Guide.md',
  ]) {
    const target = path.join(root, '前端', file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, '# Example\n');
  }
  const menu = syncRepository(root);
  assert.ok(!JSON.stringify(menu).includes('Example'));
  assert.ok(!JSON.stringify(menu).includes('Guide'));
  assert.ok(!JSON.stringify(menu).includes('Notes'));
  for (const file of [
    'code/Example.md',
    'assets/Notes.md',
    'reference/Guide.md',
  ])
    assert.ok(
      fs.existsSync(path.join(root, 'site/notes/前端/vue', file)),
      'hidden documents retain routes',
    );
  const articles = ['10.Tenth', '2.Second', 'Zebra', '1.First', 'Alpha'].map(
    (name) => ({
      text: name,
      source: '前端/vue/' + name,
      link: '/notes/前端/vue/' + name,
    }),
  );
  articles.push({
    text: '开篇',
    source: '前端/vue/README',
    link: '/notes/前端/vue/README',
  });
  articles.push({
    text: 'react',
    source: '前端/react/README',
    link: '/notes/前端/react/README',
  });
  articles.push({
    text: 'secret',
    source: '前端/vue/reference/Guide',
    link: '/notes/前端/vue/reference/Guide',
  });
  const groups = groupSidebarArticles(articles);
  assert.deepEqual(
    groups.map((group) => group.text),
    ['react', 'vue'],
  );
  assert.deepEqual(
    groups[1].items.map((item) => item.text),
    ['开篇词', 'First', 'Second', 'Tenth', 'Alpha', 'Zebra'],
  );
  assert.equal(groups[0].items[0].text, '开篇词');
} finally {
  if (
    !path
      .resolve(root)
      .startsWith(path.resolve(os.tmpdir()) + path.sep + 'cs-sidebar-')
  )
    throw new Error('Invalid fixture');
  fs.rmSync(root, {recursive: true, force: true});
}
console.log(
  'PASS: directory menus, numeric/alphabetic sorting and hidden documents with accessible routes',
);
