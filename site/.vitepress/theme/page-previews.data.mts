import {createContentLoader} from 'vitepress';
import {fileURLToPath} from 'node:url';
import {cachedGitLog} from '../content/git-history.ts';
import {cachedBuild} from '../content/build-cache.ts';
import {displayTitle} from '../shared/article-order';
import {topicFor} from '../shared/topics';

export interface Preview {
  url: string;
  title: string;
  summary: string;
  minutes: number;
  topic: string;
  status: string;
  updated: string;
  sections: {id: string; title: string; summary: string}[];
}
export declare const data: Preview[];

const loader = createContentLoader('notes/**/*.md', {
  includeSrc: true,
  render: true,
  transform(pages): Preview[] {
    const dates = new Map<string, string>();
    try {
      const log = cachedGitLog(
        fileURLToPath(new URL('../../../', import.meta.url)),
        [
          '-c',
          'core.quotepath=false',
          'log',
          '--format=DATE:%cI',
          '--name-only',
          '--',
          '*.md',
        ],
      );
      let date = '';
      for (const line of log.split(/\r?\n/)) {
        if (line.startsWith('DATE:')) date = line.slice(5);
        else if (line.trim() && !dates.has(line.trim()))
          dates.set(line.trim(), date);
      }
    } catch {
      /* Unversioned checkouts simply omit the update date. */
    }
    return pages
      .filter(
        (page) =>
          (page.src || '')
            .replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '')
            .replace(/<!--[\s\S]*?-->/g, '')
            .trim().length > 0,
      )
      .map((page) => {
        const source = page.src || '';
        const heading = source.match(/^#\s+(.+)$/m)?.[1];
        const segments = decodeURIComponent(page.url)
          .replace(/\.html$/, '')
          .split('/')
          .filter(Boolean);
        const filename = segments.at(-1) || '';
        const fallbackTitle = /^(?:README|index)$/i.test(filename)
          ? segments.at(-2) || filename
          : filename;
        const paragraphs = source
          .replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '')
          .replace(/```[\s\S]*?```/g, '')
          .replace(/^#{1,6}\s+.*$/gm, '\n')
          .replace(/^\s*\|.*$/gm, '\n')
          .replace(/^\s*(?:[-*_]\s*){3,}$/gm, '\n')
          .replace(/^\s*(?:[-+*]|\d+\.)\s+.*$/gm, '\n')
          .replace(/^\s*(?:\[\[toc\]\]|:::+.*|\[[^\]]+\]:.*)\s*$/gim, '\n')
          .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
          .replace(/<[^>]*>/g, '')
          .replace(/[*`>|]/g, '')
          .split(/\n\s*\n/)
          .map((text) => text.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        const description = String(
          page.frontmatter.description || paragraphs[0] || '',
        );
        const summary =
          description.length > 140
            ? description.slice(0, 140) + '…'
            : description;
        const html = page.html || '';
        const plain = (value: string) =>
          value
            .replace(/<[^>]*>/g, '')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\s+/g, ' ')
            .trim();
        const headings = [
          ...html.matchAll(
            /<h([1-6])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g,
          ),
        ];
        const sections = headings.map((match, index) => {
          const body = html.slice(
            match.index! + match[0].length,
            headings[index + 1]?.index,
          );
          return {
            id: match[2],
            title: plain(match[3]).replace(/\s*#$/, ''),
            summary: plain(
              body.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] || '',
            ).slice(0, 140),
          };
        });
        const text = plain(html.replace(/<svg\b[\s\S]*?<\/svg>/g, ''));
        const count =
          (text.match(/[\u3400-\u9fff]/g) || []).length +
          (text.match(/[a-zA-Z0-9_]+/g) || []).length;
        const sourcePath =
          decodeURIComponent(page.url)
            .replace(/^\/notes\//, '')
            .replace(/\.html$/, '') + '.md';
        return {
          url: page.url,
          title: displayTitle(
            String(page.frontmatter.title || heading || fallbackTitle),
          ),
          summary,
          minutes: Math.max(1, Math.ceil(count / 350)),
          topic: topicFor(page.url)?.id || '',
          status: page.frontmatter.status || '持续更新',
          updated: String(
            page.frontmatter.updated || dates.get(sourcePath) || '',
          ),
          sections,
        };
      });
  },
});

export default {
  ...loader,
  load() {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    return cachedBuild(root, 'previews', 'preview-v2', () => loader.load());
  },
};
