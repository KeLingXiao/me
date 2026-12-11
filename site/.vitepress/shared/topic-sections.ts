import {articleCollator, compareArticles} from './article-order.ts';

type Section = {title: string; sources: string[]};
// Specific articles come before directory fallbacks. Empty sections stay hidden.
const sections: Record<string, Section[]> = {
  algorithms: [
    {title: '复杂度分析', sources: []},
    {
      title: '基础数据结构',
      sources: [
        '计算机基础/数据结构与算法/数组/',
        '计算机基础/数据结构与算法/链表/',
      ],
    },
    {
      title: '树与图',
      sources: [
        '计算机基础/数据结构与算法/树/',
        '计算机基础/数据结构与算法/图/',
      ],
    },
    {title: '算法思想与实践', sources: ['计算机基础/数据结构与算法/']},
  ],
  fundamentals: [
    {title: '网络基础与分层', sources: []},
    {
      title: 'HTTP 与 HTTPS',
      sources: ['计算机基础/计算机网络/HTTP', '计算机基础/计算机网络/HTTPS'],
    },
    {title: 'TCP/IP 与传输机制', sources: ['计算机基础/计算机网络/TCP-IP']},
    {title: '实时通信与 WebSocket', sources: ['工程能力/项目实践/Websocket/']},
  ],
  frontend: [
    {title: 'JavaScript', sources: ['编程语言/JavaScript/']},
    {title: 'TypeScript', sources: ['编程语言/TypeScript/']},
    {title: 'CSS 与页面布局', sources: ['开发技术/前端/CSS/']},
    {title: '浏览器原理', sources: ['开发技术/前端/浏览器/']},
    {title: 'Vue', sources: ['开发技术/前端/框架/vue/']},
    {title: 'React', sources: ['开发技术/前端/框架/react/']},
    {title: '前端工程化', sources: ['开发技术/前端/工程化/']},
  ],
  backend: [
    {title: 'Node.js', sources: ['开发技术/Node.js/']},
    {
      title: '数据库与 MySQL',
      sources: ['开发技术/数据库/', '工程能力/项目实践/分库&分表/'],
    },
    {title: '接口与服务开发', sources: ['开发技术/后端/接口与服务开发/']},
    {title: '身份认证与权限', sources: ['工程能力/项目实践/身份与权限/']},
    {title: '缓存与数据访问', sources: ['开发技术/后端/缓存与数据访问/']},
  ],
  engineering: [
    {title: '设计模式', sources: ['工程能力/设计模式/']},
    {title: '系统设计', sources: ['工程能力/系统设计/']},
    {title: '项目组织与实践', sources: ['工程能力/项目实践/']},
    {title: '部署与交付', sources: ['工程能力/部署与交付/']},
  ],
  ai: [
    {title: '模型基础', sources: ['AI应用/模型基础/']},
    {title: 'Agent 开发', sources: ['AI应用/Agent开发/']},
    {title: '工具调用与 MCP', sources: ['AI应用/Agent开发/1.Tool&MCP']},
    {
      title: 'RAG 与知识库',
      sources: [
        'AI应用/Agent开发/2.RAG',
        'AI应用/Agent开发/3.Splitter & Loader',
      ],
    },
    {
      title: '上下文与记忆管理',
      sources: [
        'AI应用/Agent开发/4.Memory',
        'AI应用/Agent开发/上下文',
        'AI应用/Agent开发/上下文工程',
        'AI应用/Agent开发/消息类型',
      ],
    },
    {title: '结构化输出', sources: ['AI应用/Agent开发/5.OutputParser']},
    {title: 'VibeCoding', sources: ['AI应用/VibeCoding/']},
  ],
};
export function groupTopicArticles<T extends {source: string}>(
  topic: string,
  articles: T[],
) {
  const definitions = sections[topic] || [];
  const buckets = definitions.map(() => [] as T[]);
  const opening: T[] = [],
    remaining: T[] = [];
  for (const article of articles) {
    if (
      ['AI应用/README', '计算机基础/数据结构与算法/README'].includes(
        article.source,
      )
    ) {
      opening.push(article);
      continue;
    }
    const candidates = definitions.flatMap((section, index) =>
      section.sources
        .filter((source) =>
          source.endsWith('/')
            ? article.source.startsWith(source)
            : article.source === source,
        )
        .map((source) => ({index, length: source.length})),
    );
    const index =
      candidates.sort((a, b) => b.length - a.length)[0]?.index ?? -1;
    if (index >= 0) buckets[index].push(article);
    else if (/(?:^|\/)README$/i.test(article.source)) opening.push(article);
    else remaining.push(article);
  }
  const result = [
    ...(opening.length ? [{title: '开篇词', articles: opening}] : []),
    ...definitions.map((section, index) => ({
      title: section.title,
      articles: buckets[index],
    })),
    ...(remaining.length ? [{title: '其他文章', articles: remaining}] : []),
  ];
  return result
    .filter((section) => section.articles.length)
    .map((section) => {
      const directories = new Map<string, T[]>();
      for (const article of section.articles) {
        const directory = article.source.split('/').slice(0, -1).join('/');
        const entries = directories.get(directory) || [];
        entries.push(article);
        directories.set(directory, entries);
      }
      return {
        title: section.title,
        groups: [...directories]
          .sort(([a], [b]) => articleCollator.compare(a, b))
          .map(([directory, entries]) => ({
            directory,
            articles: entries.sort(compareArticles),
          })),
      };
    });
}
