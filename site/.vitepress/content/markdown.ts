import {siteConfig} from '../shared/site-config.ts';
import path from 'node:path';
import {url} from './paths.ts';
import {
  createReferenceResolver,
  type ReferenceOptions,
} from './reference-resolver.ts';

const attribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// Only the output adapters know Markdown/HTML syntax; resolution is shared.
export function createMarkdownTransformer(options: ReferenceOptions) {
  const resolve = createReferenceResolver(options);
  const base = (options.deployment ?? siteConfig).base.replace(/\/$/, '');
  function htmlHref(href: string, source: string) {
    if (href.startsWith('/notes/')) {
      const parsed = new URL(href, 'https://site.invalid/');
      return (
        base +
        parsed.pathname +
        (parsed.pathname.endsWith('.html') ? '' : '.html') +
        parsed.search +
        parsed.hash
      );
    }
    const markdown = href.match(/^([^?#]+\.md)([?#].*)?$/i);
    if (!/^[a-z]+:/i.test(href) && markdown)
      return (
        base +
        url(
          path.relative(
            options.root,
            path.resolve(path.dirname(source), decodeURI(markdown[1])),
          ),
        ) +
        '.html' +
        (markdown[2] || '')
      );
    return href;
  }
  return (content: string, source: string) =>
    content
      // Code fences are literal examples and must not trigger file operations.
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
                  const result = resolve({href, label, image: !!image, source});
                  switch (result.kind) {
                    case 'unchanged':
                      return match;
                    case 'html':
                      return result.html;
                    case 'text':
                      return `${result.label}（${result.suffix}）`;
                    case 'link':
                      return `${result.image ? '!' : ''}[${result.label}](${result.href})`;
                  }
                },
              )
              .replace(
                /<a\b([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g,
                (match, before, href, after, body) => {
                  const result = resolve({
                    href: href.replace(/&amp;/g, '&'),
                    label: body,
                    image: false,
                    source,
                  });
                  if (result.kind === 'unchanged') return match;
                  if (result.kind === 'text')
                    return `<span>${body}（${result.suffix}）</span>`;
                  if (result.kind !== 'link') return match;
                  const target = htmlHref(result.href, source);
                  const code = new URL(
                    target,
                    'https://site.invalid/',
                  ).searchParams.get('code');
                  let attributes = before + after;
                  if (code) {
                    const classes = /\bclass\s*=\s*(["'])(.*?)\1/i;
                    attributes = classes.test(attributes)
                      ? attributes.replace(
                          classes,
                          (_match: string, quote: string, value: string) =>
                            `class=${quote}${value.split(/\s+/).includes('vp-raw') ? value : value + ' vp-raw'}${quote}`,
                        )
                      : attributes + ' class="vp-raw"';
                    attributes = attributes.replace(
                      /\sdata-code-source\s*=\s*(["']).*?\1/gi,
                      '',
                    );
                    attributes += ` data-code-source="${attribute(code)}"`;
                  }
                  return `<a ${attributes.trim()} href="${attribute(target)}">${body}</a>`;
                },
              ),
      )
      .join('');
}
