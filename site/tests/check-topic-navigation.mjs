import assert from 'node:assert/strict';
import * as topicModule from '../.vitepress/shared/topics.ts';
import * as grouping from '../.vitepress/shared/topic-sections.ts';
import * as sidebarGroups from '../.vitepress/content/sidebar-groups.ts';
import {
  articleSource,
  displayTitle,
} from '../.vitepress/shared/article-order.ts';
import {loadTypeScript} from './helpers/typescript.mjs';
const {topics, topicFor} = topicModule;
assert.deepEqual(
  topics.map((topic) => topic.title),
  [
    '数据结构与算法',
    '计算机网络',
    '前端开发',
    '后端开发',
    '软件工程与架构',
    'AI 应用开发',
  ],
);
for (const [source, expected] of [
  ['开发技术/Node.js/README', 'backend'],
  ['编程语言/JavaScript/闭包Closure', 'frontend'],
  ['工程能力/项目实践/Websocket/websocket', 'fundamentals'],
  ['工程能力/项目实践/身份与权限/RBAC-ACL', 'backend'],
  ['工程能力/项目实践/分库&分表/README', 'backend'],
  ['工程能力/设计模式/README', 'engineering'],
])
  assert.equal(topicFor('/notes/' + source)?.id, expected, source);
assert.equal(
  articleSource(
    '/me/notes/' + encodeURIComponent('工程能力') + '/设计模式/1.介绍.html',
  ),
  '工程能力/设计模式/1.介绍',
);
assert.equal(displayTitle('10.单例模式'), '单例模式');
assert.equal(displayTitle('Vue2-3'), 'Vue2-3');
const articles = ['10.第十篇', '2.第二篇', 'README', '1.第一篇'].map(
  (name) => ({
    source: '工程能力/设计模式/' + name,
    text: name,
    link: '/notes/工程能力/设计模式/' + name,
  }),
);
const sections = grouping.groupTopicArticles('engineering', articles);
assert.deepEqual(
  sections.map((section) => section.title),
  ['设计模式'],
);
assert.deepEqual(
  sections[0].groups[0].articles.map((article) => article.text),
  ['README', '1.第一篇', '2.第二篇', '10.第十篇'],
);
assert.equal(
  sections.flatMap((section) =>
    section.groups.flatMap((group) => group.articles),
  ).length,
  articles.length,
);
const ai = grouping.groupTopicArticles('ai', [
  {source: 'AI应用/Agent开发/README'},
  {source: 'AI应用/Agent开发/5.OutputParser'},
]);
assert.deepEqual(
  ai.map((section) => section.title),
  ['Agent 开发', '结构化输出'],
);
const {createNavigation} = loadTypeScript(
  new URL('../.vitepress/sidebar.ts', import.meta.url),
  {
    require(name) {
      if (name === './shared/topics') return topicModule;
      if (name === './shared/topic-sections') return grouping;
      if (name === './content/sidebar-groups') return sidebarGroups;
      throw Error(name);
    },
  },
);
const {sidebar, topicNavigation} = createNavigation(
  articles.map(({text, link}) => ({text, link})),
);
assert.equal(topicNavigation[1].text, '计算机网络');
const design = sidebar['/topics/engineering'].find(
  (item) => item.text === '设计模式',
);
assert.deepEqual(
  Array.from(design.items, (item) => item.text),
  ['开篇词', '第一篇', '第二篇', '第十篇'],
);
assert.deepEqual(
  Array.from(design.items, (item) => item.link),
  sections[0].groups[0].articles.map((article) => article.link),
);
assert.ok(!JSON.stringify(sidebar).includes('面向对象与设计原则'));
assert.ok(!JSON.stringify(sidebar).includes('代码质量与编码规范'));
console.log(
  'PASS: six topics, specific source ownership, section order, README first, numeric ordering and unchanged article URLs',
);
