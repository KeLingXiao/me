import {topics} from './shared/topics';
import {displayTitle} from './shared/article-order';
import {siteConfig} from './shared/site-config';
import {defineConfig} from 'vitepress';
import {createNavigation} from './sidebar';
import {syncRepository} from './content/sync';
import {highlightText} from './plugins/markdown-highlight';
import {markdownFileReference} from './plugins/markdown-file-reference';
import {mermaidDiagrams} from './plugins/markdown-mermaid';
import {codeFileTabs} from './plugins/code-file-tabs';
import {watchRepository} from './plugins/watch-repository';
import {fileURLToPath} from 'node:url';

const {sidebar, topicNavigation} = createNavigation(
  syncRepository(fileURLToPath(new URL('../../', import.meta.url))),
);

export default defineConfig({
  transformPageData(page) {
    const topic = topics.find(
      (entry) => page.relativePath === `topics/${entry.id}.md`,
    );
    page.title = topic?.title || displayTitle(page.title);
    if (page.frontmatter.title) page.frontmatter.title = page.title;
  },
  lang: 'zh-CN',
  appearance: 'force-dark',
  title: 'CS Lab',
  description: '面向开发者的计算机知识库与系统化学习路线',
  base: siteConfig.base,
  // Keep local dependency workspaces out of page discovery and dependency scanning.
  srcExclude: [
    '.math-install/**',
    '.pnpm-local/**',
    '.pnpm-store/**',
    '.ci-check/**',
    'notes/README.md',
  ],
  vite: {
    build: {sourcemap: false},
    preview: {host: '127.0.0.1', port: 3000, strictPort: true},
    resolve: {
      alias: [
        {
          find: /^.*\/VPDocOutlineItem\.vue$/,
          replacement: fileURLToPath(
            new URL(
              './theme/features/reader/ArticleOutlineItem.vue',
              import.meta.url,
            ),
          ),
        },
      ],
    },
    worker: {format: 'es'},
    plugins: [watchRepository()],
    server: {
      host: '127.0.0.1',
      port: 3000,
      watch: {
        ignored: [
          '**/.math-install/**',
          '**/.pnpm-local/**',
          '**/.pnpm-store/**',
          '**/.ci-check/**',
          '**/.vitepress/.temp/**',
          '**/.vitepress/dist/**',
        ],
      },
    },
    optimizeDeps: {
      entries: ['.vitepress/theme/index.ts'],
    },
  },
  head: [['link', {rel: 'icon', href: 'data:,'}]],
  markdown: {
    lineNumbers: true,
    math: true,
    languageAlias: {gitignore: 'ini'},
    config(md) {
      highlightText(md);
      markdownFileReference(md);
      mermaidDiagrams(md);
      const renderFence = md.renderer.rules.fence!;
      md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
        const [language, ...flags] = tokens[index].info.trim().split(/\s+/);
        if (
          flags.includes('run') &&
          !flags.includes('no-run') &&
          ['js', 'javascript', 'ts', 'typescript', 'py', 'python'].includes(
            language,
          )
        ) {
          const lang = ['py', 'python'].includes(language)
            ? 'python'
            : ['ts', 'typescript'].includes(language)
              ? 'typescript'
              : 'javascript';
          const sources = md.utils.escapeHtml(
            JSON.stringify({[lang]: tokens[index].content}),
          );
          return `<CodeRunner title="代码片段 ${tokens[index].map?.[0] ?? index}" :sources="${sources}" />\n`;
        }
        return renderFence(tokens, index, options, env, renderer);
      };
      codeFileTabs(md);
      const renderLink =
        md.renderer.rules.link_open ||
        ((tokens, index, options, _env, renderer) =>
          renderer.renderToken(tokens, index, options));
      md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
        const href = tokens[index].attrGet('href') || '';
        // VitePress handles clicks on window capture, before the panel's
        // document listener. Opt these links out of its router explicitly.
        if (/\/(?:[^/?#]+\/)*code\//.test(href))
          tokens[index].attrJoin('class', 'vp-raw');
        const source = new URL(href, 'https://site.invalid/').searchParams.get(
          'code',
        );
        if (source) {
          tokens[index].attrJoin('class', 'vp-raw code-reference-link');
          tokens[index].attrSet('data-code-source', source);
        }
        return renderLink(tokens, index, options, env, renderer);
      };
    },
  },
  themeConfig: {
    nav: [
      {text: '首页', link: '/'},
      {text: '知识图谱', link: '/graph'},
      {text: '探索路线', link: '/notes/路线'},
      {text: '学习主题', items: topicNavigation},
    ],
    sidebar,
    socialLinks: [{icon: 'github', link: siteConfig.repository}],
    search: {
      provider: 'local',
      options: {
        detailedView: true,
        miniSearch: {
          options: {
            tokenize: (text: string) =>
              [
                ...new Intl.Segmenter('zh-CN', {granularity: 'word'}).segment(
                  text,
                ),
              ]
                .filter((part) => part.isWordLike)
                .map((part) => part.segment.toLowerCase()),
          },
        },
        translations: {
          button: {buttonText: '搜索本站', buttonAriaLabel: '搜索本站文章'},
          modal: {
            noResultsText: '没有找到相关内容',
            resetButtonTitle: '清空搜索',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },
    outline: {label: '本页目录', level: [1, 6]},
    docFooter: {prev: '上一篇', next: '下一篇'},
    sidebarMenuLabel: '目录',
    returnToTopLabel: '返回顶部',
    darkModeSwitchLabel: '切换主题',
    footer: {message: '记录学习面试与思考实践'},
  },
});
