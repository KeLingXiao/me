import type {GrammarState} from 'shiki';
import type {getHighlighter} from './highlighter';
import {splitHighlightedLines} from './editor-window.ts';

type Engine = Awaited<ReturnType<typeof getHighlighter>>;
type Block = {
  source: string;
  before?: GrammarState;
  after?: GrammarState;
  html: string;
};
const themes = {light: 'github-light', dark: 'github-dark'};
function sameState(a?: GrammarState, b?: GrammarState) {
  if (a === b) return true;
  if (!a || !b) return false;
  return Object.values(themes).every((theme) => {
    const x = a.getInternalStack(theme),
      y = b.getInternalStack(theme);
    return !!x && !!y && x.equals(y);
  });
}
// Cache the most recent revision per editor. Reuse a block only when both
// its source and the incoming grammar stacks match in both themes.
export function createIncrementalHighlight() {
  const revisions = new Map<
    string,
    {
      language: string;
      blocks: Block[];
      prefix: string;
      suffix: string;
      bytes: number;
    }
  >();
  return (engine: Engine, channel: string, code: string, language: string) => {
    const options = {lang: language, themes};
    const fallback = () => engine.codeToHtml(code + '\n', options);
    if (
      code.length < 2048 ||
      code.length > 2_000_000 ||
      ['txt', 'text', 'plaintext'].includes(language)
    )
      return fallback();
    const previous = revisions.get(channel);
    const old = previous?.language === language ? previous.blocks : [];
    const lines = code.split('\n');
    const blocks: Block[] = [];
    let state: GrammarState | undefined;
    let prefix = previous?.prefix ?? '',
      suffix = previous?.suffix ?? '';
    let bytes = code.length * 2;
    for (let i = 0; i < lines.length; i += 64) {
      const source = lines.slice(i, i + 64).join('\n');
      const cached = old[blocks.length];
      if (
        cached &&
        cached.source === source &&
        sameState(cached.before, state)
      ) {
        blocks.push(cached);
        state = cached.after;
        bytes += cached.html.length * 2;
        continue;
      }
      let root: ReturnType<Engine['codeToHast']> | undefined;
      const html = engine.codeToHtml(source, {
        ...options,
        grammarState: state,
        transformers: [
          {
            root(node) {
              root = node;
            },
          },
        ],
      });
      const after: GrammarState | undefined =
        root && engine.getLastGrammarState(root);
      const parsed = splitHighlightedLines(html);
      if (!parsed || !after) return fallback();
      prefix = parsed.prefix;
      suffix = parsed.suffix;
      const body = parsed.lines.join('\n');
      blocks.push({source, before: state, after, html: body});
      bytes += body.length * 2;
      state = after;
    }
    revisions.delete(channel);
    if (bytes <= 12 * 1024 * 1024) {
      let total = bytes;
      for (const r of revisions.values()) total += r.bytes;
      for (const [key, r] of revisions) {
        if (revisions.size < 3 && total <= 12 * 1024 * 1024) break;
        total -= r.bytes;
        revisions.delete(key);
      }
      revisions.set(channel, {language, blocks, prefix, suffix, bytes});
    }
    return prefix + blocks.map((b) => b.html).join('\n') + suffix;
  };
}
