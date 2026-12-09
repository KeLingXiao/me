import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {importedFiles, resolveSourceFile} from '../content/source-files.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));

export function codeFileTabs(md: any, repository = root) {
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (
    tokens: any[],
    index: number,
    options: any,
    env: any,
    renderer: any,
  ) => {
    const token = tokens[index];
    const generated = path.join(repository, 'site', 'notes');
    let owner = token.src?.[0] || env.realPath || env.path;
    if (owner) owner = path.resolve(owner);
    if (owner && owner.startsWith(generated + path.sep))
      owner = path.join(repository, path.relative(generated, owner));
    // Repository articles also embed sources as ![](./code/example.ts) fences.
    const reference = token.content.trim().match(/^!\[\]\(([^\r\n)]+)\);?$/);
    if (owner && reference && !/^(?:[a-z]+:|\/)/i.test(reference[1])) {
      const target = resolveSourceFile(
        path.resolve(path.dirname(owner), reference[1]),
        repository,
      );
      if (target) {
        token.src = [target, ''];
        owner = target;
      }
    }
    const html = fence(tokens, index, options, env, renderer);
    if (!html.includes('<pre')) return html;
    // Existing VitePress groups already provide the language selector.
    let grouped = false;
    for (let i = 0; i < index; i++) {
      if (tokens[i].type === 'container_code-group_open') grouped = true;
      if (tokens[i].type === 'container_code-group_close') grouped = false;
    }
    const language = token.info.trim().match(/^[\w+-]+/)?.[0] || 'text';
    const files =
      owner &&
      /^(ts|tsx|typescript|js|jsx|javascript|mjs|mts|cjs)$/.test(language)
        ? importedFiles(token.content, owner, repository)
        : [];
    if (grouped && !files.length) return html;
    env.includes ||= [];
    for (const file of files)
      env.includes.push(file.path.split(path.sep).join('/'));
    const labels = [
      token.src
        ? path.basename(token.src[0])
        : files.length
          ? `示例.${language}`
          : language,
      ...files.map((file) => file.name),
    ];
    const languages = [language, ...files.map((file) => file.language)];
    const panels = [
      html,
      ...files.map((file) => {
        const child = Object.assign(
          Object.create(Object.getPrototypeOf(token)),
          token,
          {
            info: file.language,
            content: file.source,
            src: undefined,
          },
        );
        return fence([child], 0, options, env, renderer);
      }),
    ];
    const groupClass = grouped
      ? ` class="vp-block${/^<div class="[^"]*\bactive\b/.test(html) ? ' active' : ''}"`
      : '';
    return `<CodeFileTabs${groupClass} :labels="${md.utils.escapeHtml(JSON.stringify(labels))}" :languages="${md.utils.escapeHtml(JSON.stringify(languages))}">${panels.map((panel, i) => `<template #file${i}>${panel}</template>`).join('')}</CodeFileTabs>\n`;
  };
}
