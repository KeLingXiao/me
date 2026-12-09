import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const extensions = [
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.vue',
  '.css',
];
export function importedFiles(
  source: string,
  owner: string,
  repository = root,
) {
  const files: {
    name: string;
    language: string;
    source: string;
    path: string;
  }[] = [];
  const seen = new Set<string>();
  const inside = (file: string) => {
    const relative = path.relative(repository, file);
    return (
      !path.isAbsolute(relative) &&
      !relative.startsWith('..') &&
      !relative
        .split(path.sep)
        .some((part) => part.startsWith('.') || part === 'node_modules')
    );
  };
  const visit = (code: string, from: string) => {
    const ast = ts.createSourceFile(from, code, ts.ScriptTarget.Latest, true);
    const add = (specifier: string) => {
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) return;
      const base = path.resolve(path.dirname(from), specifier);
      const candidates = [
        base,
        ...extensions.map((ext) => base + ext),
        ...extensions.map((ext) => path.join(base, 'index' + ext)),
      ];
      if (/\.[cm]?js$/.test(base))
        candidates.push(base.replace(/\.[cm]?js$/, '.ts'));
      const target = candidates.find(
        (file) =>
          inside(file) &&
          extensions.includes(path.extname(file)) &&
          fs.existsSync(file) &&
          fs.statSync(file).isFile(),
      );
      if (!target) return;
      const real = fs.realpathSync(target);
      if (!inside(real) || seen.has(real)) return;
      seen.add(real);
      const content = fs.readFileSync(real, 'utf8');
      const extension = path.extname(real).slice(1);
      files.push({
        name: path
          .relative(path.dirname(owner), target)
          .split(path.sep)
          .join('/'),
        language:
          (
            {
              tsx: 'tsx',
              ts: 'ts',
              mts: 'ts',
              js: 'js',
              jsx: 'jsx',
              mjs: 'js',
              cjs: 'js',
            } as Record<string, string>
          )[extension] || extension,
        source: content,
        path: real,
      });
      visit(content, real);
    };
    const walk = (node: ts.Node) => {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      )
        add(node.moduleSpecifier.text);
      if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) &&
            node.expression.text === 'require')) &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      )
        add(node.arguments[0].text);
      ts.forEachChild(node, walk);
    };
    walk(ast);
  };
  if (fs.existsSync(owner)) seen.add(fs.realpathSync(owner));
  visit(source, owner);
  return files;
}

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
      const target = path.resolve(path.dirname(owner), reference[1]);
      const relative = path.relative(repository, target);
      if (
        !path.isAbsolute(relative) &&
        !relative.startsWith('..') &&
        !relative
          .split(path.sep)
          .some((part) => part.startsWith('.') || part === 'node_modules') &&
        extensions.includes(path.extname(target)) &&
        fs.existsSync(target)
      ) {
        const real = fs.realpathSync(target);
        const realRelative = path.relative(repository, real);
        if (
          !path.isAbsolute(realRelative) &&
          !realRelative.startsWith('..') &&
          !realRelative
            .split(path.sep)
            .some((part) => part.startsWith('.') || part === 'node_modules')
        ) {
          token.src = [real, ''];
          owner = real;
        }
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
