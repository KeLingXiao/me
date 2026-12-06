import type {DefaultTheme} from 'vitepress';
import {repositoryMenu} from './repository-menu';
import {topics as knowledgeTopics, topicUrl} from './topics';

type Item = DefaultTheme.SidebarItem;
type Article = {text: string; link: string; source: string};
const articles: Article[] = [];
const aliases: Record<string, string> = {
  array: '数组：原理与应用',
  linklist: '链表：原理与应用',
  Node与JS: 'Node.js 与 JavaScript',
  'TCP-IP': 'TCP/IP 协议',
  URL到页面全流程: '从 URL 到页面呈现',
  'Tool&MCP': '工具调用与 MCP',
  DI与IOC: '依赖注入与控制反转',
  Mutirepo和Monorepo: '多仓库与 Monorepo',
  '1.两数之和': '两数之和',
};
function collect(items: Item[]) {
  for (const item of items) {
    if (item.link) {
      const source = decodeURIComponent(item.link).replace('/notes/', '');
      // 图片资料目录不进入阅读导航；原文仍可通过搜索访问。
      if (
        !source.includes('/images/') &&
        !source.includes('/assets/') &&
        source !== 'README'
      ) {
        const title = item.text || '未命名笔记';
        articles.push({
          text: aliases[title] || title.replace(/ 引导页$/, ''),
          link: item.link,
          source,
        });
      }
    }
    if (item.items) collect(item.items);
  }
}
collect(repositoryMenu);

const topics = knowledgeTopics.map((topic) => ({
  ...topic,
  home: topicUrl(topic.id),
  sections:
    topic.id === 'ai'
      ? ([
          ['模型与 Agent 基础', /模型基础\/|Agent开发\/README/],
          ['工具、检索与记忆', /Tool&MCP|RAG|Splitter|Loader|Memory/],
          ['Vibe Coding', /VibeCoding\//],
        ] as [string, RegExp][])
      : ([] as [string, RegExp][]),
}));
export const topicNavigation = topics
  .filter((topic) => topic.home !== '/')
  .map((topic) => ({text: topic.title, link: topic.home}));

const topicLinks: Item[] = topics.map((topic) => ({
  text: topic.title,
  link: topic.home,
}));
const overview: Item[] = [
  {
    text: '开始阅读',
    items: [
      {text: '首页', link: '/'},
      {text: '探索路线', link: '/notes/路线'},
    ],
  },
  {text: '学习主题', items: topicLinks},
];
const navigation = (): Item => ({
  text: '导航',
  items: [
    {text: '首页', link: '/'},
    {text: '探索路线', link: '/notes/路线'},
  ],
});
export const sidebar: DefaultTheme.Sidebar = {'/': overview};
for (const topic of topics) {
  const selected = articles.filter((article) =>
    topic.roots.some((root) => article.source.startsWith(root)),
  );
  const used = new Set<string>();
  const sections: Item[] = [];
  for (const [title, pattern] of topic.sections) {
    const matches = selected.filter(
      (article) => !used.has(article.link) && pattern.test(article.source),
    );
    if (!matches.length) continue;
    matches.forEach((article) => used.add(article.link));
    sections.push({
      text: title,
      collapsed: matches.length > 6,
      items: matches.map(({text, link}) => ({text, link})),
    });
  }
  const rest = selected.filter((article) => !used.has(article.link));
  sections.push(
    ...rest
      .filter((article) => article.link !== topic.home)
      .map(({text, link}) => ({text, link})),
  );
  const menu: Item[] = [
    navigation(),
    {text: topic.title, items: [{text: '主题概览', link: topic.home}]},
    ...sections,
  ];
  sidebar[topic.home] = menu;
  for (const root of topic.roots) {
    sidebar['/notes/' + root] = menu;
    sidebar['/notes/' + root.split('/').map(encodeURIComponent).join('/')] =
      menu;
  }
}
