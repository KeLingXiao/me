import fs from 'node:fs';
import path from 'node:path';
import {isCodePath, url} from './paths.ts';
import type {CodeSource} from '../shared/code-source.ts';
import {importedFiles} from '../code-file-tabs.ts';
// Each synchronization owns a fresh index; importing this module has no IO effects.
export function createCodeReferences(root: string) {
  const codeReferences: Record<string, CodeSource> = {};
  function codeReference(
    source: string,
    relative: string,
    href: string,
    article: string,
  ) {
    const extension = path.extname(source).slice(1);
    const languages: Record<string, string> = {
      ts: 'typescript',
      js: 'javascript',
      mts: 'typescript',
      mjs: 'javascript',
      vue: 'vue',
      json: 'json',
      css: 'css',
      html: 'html',
      py: 'python',
      txt: 'text',
    };
    if (
      !languages[extension] ||
      !fs.existsSync(source) ||
      !fs.statSync(source).isFile()
    )
      return null;
    const realSource = fs.realpathSync(source);
    if (!isCodePath(path.relative(root, realSource))) return null;
    const key = relative.split(path.sep).join('/');
    codeReferences[key] = {
      path: key,
      name: path.basename(source),
      language: languages[extension],
      source: fs.readFileSync(source, 'utf8'),
    };
    codeReferences[key].dependencies = importedFiles(
      codeReferences[key].source,
      source,
      root,
    ).map((file) => ({
      path: path.relative(root, file.path).split(path.sep).join('/'),
      name: file.name,
      language: file.language,
      source: file.source,
    }));
    const parameters = new URLSearchParams({code: key});
    const original = new URL(href, 'https://repository.invalid/');
    if (original.searchParams.get('run') === '0') parameters.set('run', '0');
    if (original.hash)
      parameters.set('symbol', decodeURIComponent(original.hash.slice(1)));
    const articleUrl = url(path.relative(root, article));
    return (
      (articleUrl === '/' ? '/' : articleUrl + '.html') +
      '?' +
      parameters.toString()
    );
  }

  return {entries: codeReferences, resolve: codeReference};
}
