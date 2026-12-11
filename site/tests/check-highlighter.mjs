import assert from 'node:assert/strict';
import {getHighlighter} from '../.vitepress/theme/features/code/highlighter.ts';
const plain = await getHighlighter('text');
assert.equal(plain.getLoadedLanguages().length, 0);
const js = await getHighlighter('js');
assert.ok(js.getLoadedLanguages().includes('javascript'));
assert.ok(!js.getLoadedLanguages().includes('python'));
assert.ok(!js.getLoadedLanguages().includes('vue'));
assert.equal(await getHighlighter('javascript'), js);
await Promise.all([
  getHighlighter('vue'),
  getHighlighter('vue'),
  getHighlighter('ts'),
]);
const vue =
  '<script setup lang="ts">\nconst value: number = 1\n</script>\n<template><div>{{ value }}</div></template>\n<style>.box { color: red }</style>';
const html = js.codeToHtml(vue, {lang: 'vue', theme: 'github-dark'});
assert.ok(html.includes('color:'));
for (const language of ['python', 'json', 'css', 'html', 'typescript']) {
  const h = await getHighlighter(language);
  assert.ok(h.getLoadedLanguages().includes(language));
}
await assert.rejects(getHighlighter('unknown'), /Unsupported language/);
console.log(
  'PASS: lazy grammars, aliases, concurrent loading and embedded Vue languages',
);
