import {createOnigurumaEngine} from 'shiki/engine/oniguruma';
import {createHighlighterCore} from 'shiki/core';
import light from 'shiki/themes/github-light.mjs';
import dark from 'shiki/themes/github-dark.mjs';

const loaders = {
  javascript: () => import('shiki/langs/javascript.mjs'),
  python: () => import('shiki/langs/python.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  vue: () => import('shiki/langs/vue.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  html: () => import('shiki/langs/html.mjs'),
};
const aliases: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
};
const engine = createHighlighterCore({
  themes: [light, dark],
  langs: [],
  engine: createOnigurumaEngine(import('shiki/wasm')),
});
const loading = new Map<string, Promise<void>>();
export async function getHighlighter(language: string) {
  const name = aliases[language] || language;
  const highlighter = await engine;
  if (name === 'text' || name === 'plaintext' || name === 'txt')
    return highlighter;
  if (!Object.hasOwn(loaders, name))
    throw new Error(`Unsupported language: ${language}`);
  if (!loading.has(name)) {
    const load = (async () => {
      // Shiki's language modules include their embedded grammar dependencies.
      const grammar = await loaders[name as keyof typeof loaders]();
      await highlighter.loadLanguage(grammar.default);
    })();
    loading.set(name, load);
    load.catch(() => loading.delete(name));
  }
  await loading.get(name);
  return highlighter;
}
