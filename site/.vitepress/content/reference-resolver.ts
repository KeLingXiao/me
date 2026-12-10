import {siteConfig, type SiteConfig} from '../shared/site-config.ts';
import fs from 'node:fs';
import path from 'node:path';
import {collator, isCodePath, url} from './paths.ts';
import {toPosixPath} from '../shared/file-path.ts';

export interface ReferenceOptions {
  deployment?: SiteConfig;
  root: string;
  publicDirectory: string;
  codeReference: (
    source: string,
    relative: string,
    href: string,
    article: string,
  ) => string | null;
  publishMarkdown: (source: string) => void;
  dependency?: (file: string) => void;
  optimizedImage?: (
    source: string,
    label?: string,
    href?: string,
  ) => string | null;
}
export type Reference = {
  href: string;
  label: string;
  image: boolean;
  source: string;
};
export type ReferenceResult =
  | {kind: 'unchanged'}
  | {kind: 'link'; href: string; label: string; image?: boolean}
  | {kind: 'text'; label: string; suffix: string}
  | {kind: 'html'; html: string};
type Context = Reference & {resolved: string; relative: string};
type Rule = (context: Context) => ReferenceResult | undefined;

// Rules handle one reference each; Markdown and HTML adapters share these results.
export function createReferenceResolver({
  root,
  deployment = siteConfig,
  publicDirectory,
  codeReference,
  publishMarkdown,
  dependency,
  optimizedImage,
}: ReferenceOptions) {
  const rules: Rule[] = [
    ({image, resolved, label, href}) => {
      const html = image ? optimizedImage?.(resolved, label, href) : null;
      if (html) return {kind: 'html', html};
    },
    ({image, resolved, label}) => {
      const asset = path.relative(publicDirectory, resolved);
      if (
        image &&
        !path.isAbsolute(asset) &&
        !asset.startsWith('..') &&
        fs.existsSync(resolved)
      )
        return {
          kind: 'link',
          image: true,
          label,
          href: '/' + asset.split(path.sep).map(encodeURIComponent).join('/'),
        };
    },
    ({resolved, relative, href, source, label}) => {
      if (!isCodePath(relative)) return;
      label ||= path.basename(resolved);
      if (
        /\.(md|markdown)$/i.test(resolved) &&
        fs.existsSync(resolved) &&
        fs.statSync(resolved).isFile()
      ) {
        publishMarkdown(resolved);
        return {
          kind: 'link',
          label,
          href:
            url(relative) +
            (href.includes('#') ? '#' + href.split('#')[1] : ''),
        };
      }
      return {
        kind: 'link',
        label,
        href:
          codeReference(resolved, relative, href, source) ||
          `${deployment.repository}/blob/${encodeURIComponent(deployment.branch)}/${toPosixPath(relative).split('/').map(encodeURIComponent).join('/')}`,
      };
    },
    ({resolved, relative, label}) => {
      if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory())
        return;
      const pages = fs
        .readdirSync(resolved)
        .filter((name) => /\.md$/i.test(name))
        .sort(collator.compare);
      const landing =
        pages.find((name) => /^(readme|index)\.md$/i.test(name)) || pages[0];
      return {
        kind: 'link',
        label: label || path.basename(resolved),
        href: landing
          ? url(path.relative(root, path.join(resolved, landing)))
          : `${deployment.repository}/tree/${encodeURIComponent(deployment.branch)}/${toPosixPath(relative).split('/').map(encodeURIComponent).join('/')}`,
      };
    },
    ({resolved, source, href, label, image}) => {
      if (fs.existsSync(resolved)) return;
      const repaired = path.resolve(
        path.dirname(source),
        '..',
        decodeURI(href.split('#')[0]),
      );
      dependency?.(repaired);
      if (fs.existsSync(repaired) && repaired.startsWith(root))
        return {kind: 'link', label, image, href: '../' + href};
      if (!image || /\.md(?:#.*)?$/i.test(href))
        return {kind: 'text', label, suffix: '链接待补充'};
    },
  ];
  return (reference: Reference): ReferenceResult => {
    const {href, label, source} = reference;
    if (href === 'url' || href === './url')
      return {kind: 'text', label, suffix: '待补充'};
    if (/^(?:[a-z]+:|#|\/)/i.test(href)) return {kind: 'unchanged'};
    const resolved = path.resolve(
      path.dirname(source),
      decodeURI(href.split(/[?#]/)[0]),
    );
    const context = {
      ...reference,
      resolved,
      relative: path.relative(root, resolved),
    };
    dependency?.(resolved);
    for (const rule of rules) {
      const result = rule(context);
      if (result) return result;
    }
    return {kind: 'link', href, label, image: reference.image};
  };
}
