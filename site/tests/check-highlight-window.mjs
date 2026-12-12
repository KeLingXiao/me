import assert from 'node:assert/strict';
import {getHighlighter} from '../.vitepress/theme/features/code/highlighter.ts';
import {splitHighlightedLines} from '../.vitepress/theme/features/code/editor-window.ts';
import {createHighlightDocuments} from '../.vitepress/theme/features/code/highlight-documents.ts';
import {createHighlightWindowRequest} from '../.vitepress/theme/features/code/highlight-window-client.ts';
import {createHighlightCache} from '../.vitepress/theme/features/code/highlight-cache.ts';
const engine = await getHighlighter('typescript');
const code = Array.from({length: 10000}, (_, i) =>
  i === 5 ? '/* open' : i === 205 ? 'closed */' : `const value${i} = ${i};`,
).join('\n');
const render = (source, language) =>
  engine.codeToHtml(source + '\n', {
    lang: language,
    themes: {light: 'github-light', dark: 'github-dark'},
  });
const full = render(code, 'typescript'),
  lines = splitHighlightedLines(full);
let documents = createHighlightDocuments(),
  renders = 0;
const messages = [];
const request = createHighlightWindowRequest(async (input) => {
  messages.push(input);
  return documents(input, (code, language) => {
    renders++;
    return render(code, language);
  });
});
const input = {
  code,
  language: 'typescript',
  channel: 'test',
  start: 100,
  end: 132,
};
const first = await request(input);
assert.equal(
  first,
  lines.prefix + lines.lines.slice(100, 132).join('\n') + lines.suffix,
  'multiline comments preserve full-document grammar state',
);
assert.ok(first.length < full.length / 100);
const second = await request({...input, start: 9000, end: 9032});
assert.equal(
  second,
  lines.prefix + lines.lines.slice(9000, 9032).join('\n') + lines.suffix,
);
assert.equal(renders, 1, 'scrolling reuses Worker output');
assert.equal(messages[1].code, undefined, 'scrolling sends no source text');
documents = createHighlightDocuments();
await request({...input, start: 500, end: 532});
assert.equal(messages.at(-2).code, undefined);
assert.equal(
  messages.at(-1).code,
  code,
  'worker retirement/cache eviction retries with source',
);
const small = createHighlightDocuments(20);
assert.equal(
  JSON.parse(
    small(
      {document: 'a', code: 'a', language: 'typescript', start: 0, end: 1},
      render,
    ),
  ).html.includes('shiki'),
  true,
);
assert.equal(
  JSON.parse(
    small({document: 'a', language: 'typescript', start: 0, end: 1}, render),
  ).missing,
  true,
);
let calls = 0;
const cache = createHighlightCache(async (input) => {
  calls++;
  return String(input.start);
});
assert.equal(await cache({...input, code: 'small', start: 0}), '0');
assert.equal(await cache({...input, code: 'small', start: 10}), '10');
assert.equal(await cache({...input, code: 'small', start: 0}), '0');
assert.equal(calls, 2, 'viewport is part of cache identity');
const controller = new AbortController();
controller.abort();
await assert.rejects(request(input, controller.signal), {name: 'AbortError'});
console.log(
  `PASS: viewport highlighting, cross-line grammar, bounded cache and Worker recovery (${full.length} -> ${first.length} HTML characters)`,
);
