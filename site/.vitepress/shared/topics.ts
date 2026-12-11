// 首页、导航、图谱与学习路线共用的分类，避免入口与实际内容不一致。
export const topics = [
  {
    id: 'algorithms',
    title: '数据结构与算法',
    symbol: '[]',
    description: '理解数据组织方式，练习分析与解决问题。',
    detail: '数组 · 链表 · 复杂度 · 算法实践',
    roots: ['计算机基础/数据结构与算法/'],
  },
  {
    id: 'fundamentals',
    title: '计算机网络',
    symbol: '#',
    description: '理解网络分层、传输协议与实时通信。',
    detail: 'HTTP · TCP/IP · 网络通信',
    roots: ['计算机基础/计算机网络/', '工程能力/项目实践/Websocket/'],
  },
  {
    id: 'frontend',
    title: '前端开发',
    symbol: '</>',
    description: '从页面与组件，到框架原理和工程化。',
    detail: 'JavaScript · TypeScript · CSS · Vue · React',
    roots: ['开发技术/前端/', '编程语言/JavaScript/', '编程语言/TypeScript/'],
  },
  {
    id: 'backend',
    title: '后端开发',
    symbol: 'DB',
    description: '建立数据存储、服务与系统设计的基础。',
    detail: '数据库 · MySQL · 服务端基础',
    roots: [
      '开发技术/Node.js/',
      '开发技术/数据库/',
      '开发技术/后端/',
      '工程能力/项目实践/身份与权限/',
      '工程能力/项目实践/分库&分表/',
    ],
  },
  {
    id: 'engineering',
    title: '软件工程与架构',
    symbol: '+',
    description: '把知识带进项目，写出可靠、易维护的代码。',
    detail: '设计模式 · 系统设计 · 项目实践 · 部署交付',
    roots: ['工程能力/'],
  },
  {
    id: 'ai',
    title: 'AI 应用开发',
    symbol: '*',
    description: '从模型调用到工具、检索增强与 Agent 实践。',
    detail: 'LLM · Tool / MCP · RAG · Memory',
    roots: ['AI应用/'],
  },
] as const;

export function topicFor(url: string) {
  let source = url;
  try {
    source = decodeURIComponent(url)
      .replace(/^\/me\//, '/')
      .replace(/^\/notes\//, '');
  } catch {}
  return topics
    .flatMap((topic) => topic.roots.map((root) => ({topic, root})))
    .filter(({root}) => source.startsWith(root))
    .sort((a, b) => b.root.length - a.root.length)[0]?.topic;
}

export const topicUrl = (id: string) => `/topics/${id}`;
