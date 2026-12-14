export type Stage = {
  title: string;
  goal: string;
  prerequisites: string;
  task: string;
  criteria: string;
  sources: string[];
};
export const roadmaps: {
  id: string;
  title: string;
  description: string;
  stages: Stage[];
}[] = [
  {
    id: 'frontend',
    title: '前端开发',
    description: '打牢语言和网络基础，再走进框架、工程化与项目质量。',
    stages: [
      {
        title: '语言基础',
        goal: '理解类型、原型与 JavaScript 对象模型。',
        prerequisites: '能编写基本 JavaScript 程序',
        task: '实现一个基于原型的对象，并解释属性查找过程。',
        criteria: '能解释类型判断、原型链及继承的区别。',
        sources: [
          '编程语言/JavaScript/数据类型',
          '编程语言/JavaScript/原型与原型链',
        ],
      },
      {
        title: '页面与类型系统',
        goal: '掌握样式布局及 TypeScript 的类型表达。',
        prerequisites: 'JavaScript 基础',
        task: '用 TypeScript 描述一个组件的数据和函数接口。',
        criteria: '能解释类型收窄，并完成一个自适应布局。',
        sources: ['开发技术/前端/CSS/README', '编程语言/TypeScript/TS类型系统'],
      },
      {
        title: '网络与运行时',
        goal: '理解浏览器通信及服务端 JavaScript 的运行方式。',
        prerequisites: '语言基础',
        task: '观察一次 HTTP 请求，记录请求头、响应头与状态码。',
        criteria: '能解释 HTTP 请求过程与 Node.js 的职责。',
        sources: ['计算机基础/计算机网络/HTTP', '开发技术/Node.js/Node与JS'],
      },
      {
        title: '框架原理',
        goal: '建立响应式、虚拟 DOM 与组件更新的整体认识。',
        prerequisites: '对象、闭包与原型',
        task: '实现一个简化的响应式对象，观察数据更新。',
        criteria: '能讲清依赖收集、派发更新与组件渲染。',
        sources: [
          '开发技术/前端/框架/vue/Vue2-3',
          '开发技术/前端/框架/react/README',
        ],
      },
      {
        title: '工程与项目实践',
        goal: '把构建、组织方式与代码质量联系起来。',
        prerequisites: '完成一个组件项目',
        task: '为现有项目整理目录和构建流程，写下取舍理由。',
        criteria: '能解释构建流程，并给出具体的质量改进方案。',
        sources: [
          '开发技术/前端/工程化/README',
          '工程能力/项目实践/Mutirepo和Monorepo/README',
          '工程能力/项目实践/高质量代码/README',
        ],
      },
    ],
  },
  {
    id: 'backend',
    title: '后端基础',
    description: '围绕站内已有内容，建立运行时、网络、数据与交付的基础。',
    stages: [
      {
        title: '运行时与通信',
        goal: '理解 Node.js 与 HTTP 的基本模型。',
        prerequisites: '一门编程语言基础',
        task: '创建一个简单 HTTP 服务，返回结构化数据。',
        criteria: '能解释服务如何接收请求并生成响应。',
        sources: [
          '开发技术/Node.js/Node与JS',
          '计算机基础/计算机网络/HTTP',
          '计算机基础/计算机网络/TCP-IP',
        ],
      },
      {
        title: '数据库基础',
        goal: '理解关系数据的组织与存储。',
        prerequisites: '能读写简单的数据结构',
        task: '设计文章、分类和收藏三张表，并编写查询。',
        criteria: '能解释表的关系与基本查询的执行目的。',
        sources: [
          '开发技术/数据库/MySQL/1.DB通识',
          '开发技术/数据库/MySQL/README',
        ],
      },
      {
        title: '服务设计',
        goal: '用模式和质量标准组织业务代码。',
        prerequisites: '完成一个基础服务',
        task: '用适配器封装两个不同的数据来源。',
        criteria: '能说明抽象边界及其对可维护性的影响。',
        sources: [
          '工程能力/设计模式/13.适配器模式',
          '工程能力/设计模式/1.代码质量评判方法论',
        ],
      },
      {
        title: '部署与实时通信',
        goal: '把本地服务带到可重复运行的环境。',
        prerequisites: '基础网络与服务设计',
        task: '容器化服务并实现一次 WebSocket 消息交互。',
        criteria: '能重复启动服务，并解释 HTTP 与 WebSocket 的区别。',
        sources: [
          '工程能力/部署与交付/Docker/README',
          '工程能力/项目实践/Websocket/websocket',
        ],
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI Agent',
    description: '从理解模型到知识增强，逐步搭建自己的 Agent 学习框架。',
    stages: [
      {
        title: '模型与 Agent 基础',
        goal: '区分模型生成与 Agent 的执行过程。',
        prerequisites: '基本编程能力',
        task: '画出一次模型调用与一次 Agent 执行的步骤。',
        criteria: '能解释 LLM、Token、工具与 Agent 的关系。',
        sources: ['AI应用/模型基础/通识', 'AI应用/Agent开发/README'],
      },
      {
        title: '工具调用与 MCP',
        goal: '理解模型如何通过工具与外部系统交互。',
        prerequisites: '模型与 Agent 基础',
        task: '设计一个查询工具的输入、输出与错误处理。',
        criteria: '能说明模型决策与工具执行的边界。',
        sources: ['AI应用/Agent开发/1.Tool&MCP'],
      },
      {
        title: '文档处理',
        goal: '把原始资料转换成可检索的文本片段。',
        prerequisites: '文本和文件处理基础',
        task: '对同一文档尝试两种分块策略，比较上下文完整性。',
        criteria: '能解释 Loader、Splitter、chunk size 与 overlap。',
        sources: ['AI应用/Agent开发/3.Splitter & Loader'],
      },
      {
        title: '检索增强生成',
        goal: '串联检索、上下文组织与答案生成。',
        prerequisites: '文档处理与模型调用',
        task: '用自己的笔记构建一个小型检索问答实验。',
        criteria: '能定位文档处理、召回或生成环节的问题。',
        sources: ['AI应用/Agent开发/2.RAG'],
      },
      {
        title: '记忆管理',
        goal: '理解短期与长期记忆对上下文的作用。',
        prerequisites: '工具调用与 RAG',
        task: '为多轮对话设计记忆保留和清理策略。',
        criteria: '能解释历史消息、检索资料与长期记忆的区别。',
        sources: ['AI应用/Agent开发/4.Memory'],
      },
      {
        title: '工程实践',
        goal: '把代码阅读和验证流程融入 AI 辅助开发。',
        prerequisites: '完成一个基础 Agent 实验',
        task: '为实验补充失败案例、运行记录和人工检查步骤。',
        criteria: '能独立复现一次失败并验证修正结果。',
        sources: [
          'AI应用/VibeCoding/10.技巧篇',
          'AI应用/VibeCoding/1.VibeCoding-SDD',
        ],
      },
    ],
  },
];
