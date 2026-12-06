import fs from 'node:fs';
import path from 'node:path';
import {collator, isCodePath, url} from './paths.ts';
import type {createCodeReferences} from './code-references.ts';
interface MarkdownOptions {
  root: string;
  publicDirectory: string;
  codeReference: ReturnType<typeof createCodeReferences>['resolve'];
  publishMarkdown: (source: string) => void;
  dependency?: (file: string) => void;
  optimizedImage?: (
    source: string,
    label?: string,
    href?: string,
  ) => string | null;
}
// Converts article links; publishing referenced documents is delegated to the caller.
export function createMarkdownTransformer({
  root,
  publicDirectory,
  codeReference,
  publishMarkdown,
  optimizedImage,
  dependency,
}: MarkdownOptions) {
  function prepareMarkdown(content: string, source: string) {
    // 只处理 Markdown 正文，代码围栏保持原样。
    return content
      .split(
        /(^\s*```[^\n]*\n[\s\S]*?^\s*```\s*$|^\s*~~~[^\n]*\n[\s\S]*?^\s*~~~\s*$)/m,
      )
      .map((part, index) =>
        index % 2
          ? part
          : part
              .replace(
                /(!?)\[([^\]]*)\]\(([^\s)]+)\)/g,
                (match, image, label, href) => {
                  if (href === 'url' || href === './url')
                    return `${label}（待补充）`;
                  if (/^(?:[a-z]+:|#|\/)/i.test(href)) return match;
                  const resolved = path.resolve(
                    path.dirname(source),
                    decodeURI(href.split(/[?#]/)[0]),
                  );
                  const relative = path.relative(root, resolved);
                  dependency?.(resolved);
                  const optimized = image
                    ? optimizedImage?.(resolved, label, href)
                    : null;
                  if (optimized) return optimized;
                  const publicAsset = path.relative(publicDirectory, resolved);
                  if (
                    image &&
                    !path.isAbsolute(publicAsset) &&
                    !publicAsset.startsWith('..') &&
                    fs.existsSync(resolved)
                  ) {
                    return `![${label}](/${publicAsset.split(path.sep).map(encodeURIComponent).join('/')})`;
                  }
                  if (isCodePath(relative)) {
                    if (
                      /\.(md|markdown)$/i.test(resolved) &&
                      fs.existsSync(resolved) &&
                      fs.statSync(resolved).isFile()
                    ) {
                      publishMarkdown(resolved);
                      return `[${label || path.basename(resolved)}](${url(relative)}${href.includes('#') ? '#' + href.split('#')[1] : ''})`;
                    }
                    const reference = codeReference(
                      resolved,
                      relative,
                      href,
                      source,
                    );
                    if (reference)
                      return `[${label || path.basename(resolved)}](${reference})`;
                    return `[${label || path.basename(resolved)}](https://github.com/Like-Su/me/blob/main/${relative.split(path.sep).map(encodeURIComponent).join('/')})`;
                  }
                  if (
                    fs.existsSync(resolved) &&
                    fs.statSync(resolved).isDirectory()
                  ) {
                    const pages = fs
                      .readdirSync(resolved)
                      .filter((name) => /\.md$/i.test(name))
                      .sort(collator.compare);
                    const landing =
                      pages.find((name) =>
                        /^(readme|index)\.md$/i.test(name),
                      ) || pages[0];
                    if (landing)
                      return `[${label || path.basename(resolved)}](${url(path.relative(root, path.join(resolved, landing)))})`;
                    return `[${label || path.basename(resolved)}](https://github.com/Like-Su/me/tree/main/${relative.split(path.sep).map(encodeURIComponent).join('/')})`;
                  }
                  if (!fs.existsSync(resolved)) {
                    const repaired = path.resolve(
                      path.dirname(source),
                      '..',
                      decodeURI(href.split('#')[0]),
                    );
                    dependency?.(repaired);
                    if (fs.existsSync(repaired) && repaired.startsWith(root)) {
                      return `${image}[${label}](../${href})`;
                    }
                    if (!image || /\.md(?:#.*)?$/i.test(href))
                      return `${label}（链接待补充）`;
                  }
                  return match;
                },
              )
              .replace(
                /<a\b([^>]*?)href="([^"#]+)"([^>]*)>([\s\S]*?)<\/a>/g,
                (match, before, href, after, body) => {
                  if (/^(?:[a-z]+:|#|\/)/i.test(href)) return match;
                  const converted = prepareMarkdown(`[链接](${href})`, source);
                  let target = converted.match(/^\[链接\]\((.*)\)$/)?.[1];
                  // 原始 HTML 不经过 VitePress 的 Markdown 链接处理，显式补齐部署路径。
                  if (target?.startsWith('/notes/')) {
                    const parsed = new URL(target, 'https://site.invalid/');
                    target =
                      '/me' +
                      parsed.pathname +
                      (parsed.pathname.endsWith('.html') ? '' : '.html') +
                      parsed.search +
                      parsed.hash;
                  } else if (
                    target &&
                    !/^[a-z]+:/i.test(target) &&
                    /\.md$/i.test(target)
                  ) {
                    target =
                      '/me' +
                      url(
                        path.relative(
                          root,
                          path.resolve(path.dirname(source), decodeURI(target)),
                        ),
                      ) +
                      '.html';
                  }
                  const code = target
                    ? new URL(target, 'https://site.invalid/').searchParams.get(
                        'code',
                      )
                    : null;
                  return target
                    ? `<a ${before}href="${target.replace(/&/g, '&amp;')}"${code ? ' class="vp-raw" data-code-source="' + code.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"' : ''}${after}>${body}</a>`
                    : `<span>${body}（链接待补充）</span>`;
                },
              ),
      )
      .join('');
  }

  return prepareMarkdown;
}
