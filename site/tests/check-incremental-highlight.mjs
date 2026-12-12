import assert from 'node:assert/strict';
import {createIncrementalHighlight} from '../.vitepress/theme/features/code/incremental-highlight.ts';
import {getHighlighter} from '../.vitepress/theme/features/code/highlighter.ts';
const render = createIncrementalHighlight();
const engine = await getHighlighter('typescript');
let calls = 0;
const counted = {
  codeToHtml(...args) {
    calls++;
    return engine.codeToHtml(...args);
  },
  getLastGrammarState: engine.getLastGrammarState,
};
const lines = Array.from(
  {length: 300},
  (_, i) => 'const value' + i + ' = ' + i + ';',
);
function verify() {
  calls = 0;
  const code = lines.join('\n');
  const output = render(counted, 'editor', code, 'typescript');
  const reference = engine.codeToHtml(code, {
    lang: 'typescript',
    themes: {light: 'github-light', dark: 'github-dark'},
  });
  if (output !== reference) {
    const pos = [...output].findIndex((c, i) => c !== reference[i]);
    throw new Error(
      'Mismatch at ' +
        pos +
        ' ' +
        output.slice(pos - 30, pos + 80) +
        ' vs ' +
        reference.slice(pos - 30, pos + 80),
    );
  }
}
verify();
assert.equal(calls, 5);
lines[134] = 'const edited = 42;';
verify();
assert.equal(calls, 1);
lines[61] = '/* begin';
lines[205] = 'end */';
verify();
lines[61] = 'const s = `hello';
lines[205] = 'world`;';
verify();
lines.splice(40, 1);
verify();
console.log(
  'PASS: incremental blocks match whole-document themes for edits and multiline grammar changes',
);
