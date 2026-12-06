import { JSONLoader } from "@langchain/classic/document_loaders/fs/json";

const loader = new JSONLoader(
  "./data/knowledge.json" /** 选择读取的字段 "category" */,
);

const documents = await loader.load();

console.log(documents.map((document) => document.pageContent));
console.log(documents);
/*
[
  '哈希表',
  '数据结构',
  '哈希表通过哈希函数将键映射到桶，在合理负载和散列条件下，平均查询时间复杂度为 O(1)。',
  '初级',
  '哈希冲突',
  '数据结构',
  '不同的键映射到同一桶时发生哈希冲突，可采用链式地址法或开放寻址法处理。',
  '初级',
  '负载因子',
  '数据结构',
  '负载因子是元素数量与桶数量之比，常用于判断是否需要扩容。',
  '初级',
  '红黑树',
  '数据结构',
  '红黑树是一种自平衡二叉搜索树，查找、插入和删除的最坏时间复杂度为 O(log n)。',
  '中级',
  'LRU 缓存',
  '数据结构',
  'LRU 淘汰最近最少使用的条目，通常使用哈希表与双向链表实现。',
  '中级',
  'HTTP',
  '计算机网络',
  'HTTP 是应用层协议，用于客户端和服务器之间交换请求与响应。',
  '初级',
  'TCP',
  '计算机网络',
  'TCP 提供面向连接、可靠且有序的字节流传输服务。',
  '初级',
  'Redis',
  '后端开发',
  'Redis 是支持多种数据结构的内存数据存储系统，常用于缓存和限流。',
  '中级',
  '大文件分片上传',
  '工程实践',
  '将大文件划分为多个分片独立上传，并在全部分片上传成功后完成合并。',
  '中级',
  'Document Loader',
  'AI 应用开发',
  '文档加载器负责读取外部数据并转换成统一的文档结构。',
  '初级',
  'Text Splitter',
  'AI 应用开发',
  '文本切分器将长文本分割成较小的片段，可为相邻片段设置重叠内容。',
  '初级',
  'RAG',
  'AI 应用开发',
  '检索增强生成先检索与问题相关的资料，再将资料作为上下文提供给语言模型。',
  '中级'
]
[
  Document {
    pageContent: '哈希表',
    metadata: { source: './data/knowledge.json', line: 1 },
    id: undefined
  },
  Document {
    pageContent: '数据结构',
    metadata: { source: './data/knowledge.json', line: 2 },
    id: undefined
  },
  Document {
    pageContent: '哈希表通过哈希函数将键映射到桶，在合理负载和散列条件下，平均查询时间复杂度为 O(1)。',
    metadata: { source: './data/knowledge.json', line: 3 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 4 },
    id: undefined
  },
  Document {
    pageContent: '哈希冲突',
    metadata: { source: './data/knowledge.json', line: 5 },
    id: undefined
  },
  Document {
    pageContent: '数据结构',
    metadata: { source: './data/knowledge.json', line: 6 },
    id: undefined
  },
  Document {
    pageContent: '不同的键映射到同一桶时发生哈希冲突，可采用链式地址法或开放寻址法处理。',
    metadata: { source: './data/knowledge.json', line: 7 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 8 },
    id: undefined
  },
  Document {
    pageContent: '负载因子',
    metadata: { source: './data/knowledge.json', line: 9 },
    id: undefined
  },
  Document {
    pageContent: '数据结构',
    metadata: { source: './data/knowledge.json', line: 10 },
    id: undefined
  },
  Document {
    pageContent: '负载因子是元素数量与桶数量之比，常用于判断是否需要扩容。',
    metadata: { source: './data/knowledge.json', line: 11 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 12 },
    id: undefined
  },
  Document {
    pageContent: '红黑树',
    metadata: { source: './data/knowledge.json', line: 13 },
    id: undefined
  },
  Document {
    pageContent: '数据结构',
    metadata: { source: './data/knowledge.json', line: 14 },
    id: undefined
  },
  Document {
    pageContent: '红黑树是一种自平衡二叉搜索树，查找、插入和删除的最坏时间复杂度为 O(log n)。',
    metadata: { source: './data/knowledge.json', line: 15 },
    id: undefined
  },
  Document {
    pageContent: '中级',
    metadata: { source: './data/knowledge.json', line: 16 },
    id: undefined
  },
  Document {
    pageContent: 'LRU 缓存',
    metadata: { source: './data/knowledge.json', line: 17 },
    id: undefined
  },
  Document {
    pageContent: '数据结构',
    metadata: { source: './data/knowledge.json', line: 18 },
    id: undefined
  },
  Document {
    pageContent: 'LRU 淘汰最近最少使用的条目，通常使用哈希表与双向链表实现。',
    metadata: { source: './data/knowledge.json', line: 19 },
    id: undefined
  },
  Document {
    pageContent: '中级',
    metadata: { source: './data/knowledge.json', line: 20 },
    id: undefined
  },
  Document {
    pageContent: 'HTTP',
    metadata: { source: './data/knowledge.json', line: 21 },
    id: undefined
  },
  Document {
    pageContent: '计算机网络',
    metadata: { source: './data/knowledge.json', line: 22 },
    id: undefined
  },
  Document {
    pageContent: 'HTTP 是应用层协议，用于客户端和服务器之间交换请求与响应。',
    metadata: { source: './data/knowledge.json', line: 23 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 24 },
    id: undefined
  },
  Document {
    pageContent: 'TCP',
    metadata: { source: './data/knowledge.json', line: 25 },
    id: undefined
  },
  Document {
    pageContent: '计算机网络',
    metadata: { source: './data/knowledge.json', line: 26 },
    id: undefined
  },
  Document {
    pageContent: 'TCP 提供面向连接、可靠且有序的字节流传输服务。',
    metadata: { source: './data/knowledge.json', line: 27 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 28 },
    id: undefined
  },
  Document {
    pageContent: 'Redis',
    metadata: { source: './data/knowledge.json', line: 29 },
    id: undefined
  },
  Document {
    pageContent: '后端开发',
    metadata: { source: './data/knowledge.json', line: 30 },
    id: undefined
  },
  Document {
    pageContent: 'Redis 是支持多种数据结构的内存数据存储系统，常用于缓存和限流。',
    metadata: { source: './data/knowledge.json', line: 31 },
    id: undefined
  },
  Document {
    pageContent: '中级',
    metadata: { source: './data/knowledge.json', line: 32 },
    id: undefined
  },
  Document {
    pageContent: '大文件分片上传',
    metadata: { source: './data/knowledge.json', line: 33 },
    id: undefined
  },
  Document {
    pageContent: '工程实践',
    metadata: { source: './data/knowledge.json', line: 34 },
    id: undefined
  },
  Document {
    pageContent: '将大文件划分为多个分片独立上传，并在全部分片上传成功后完成合并。',
    metadata: { source: './data/knowledge.json', line: 35 },
    id: undefined
  },
  Document {
    pageContent: '中级',
    metadata: { source: './data/knowledge.json', line: 36 },
    id: undefined
  },
  Document {
    pageContent: 'Document Loader',
    metadata: { source: './data/knowledge.json', line: 37 },
    id: undefined
  },
  Document {
    pageContent: 'AI 应用开发',
    metadata: { source: './data/knowledge.json', line: 38 },
    id: undefined
  },
  Document {
    pageContent: '文档加载器负责读取外部数据并转换成统一的文档结构。',
    metadata: { source: './data/knowledge.json', line: 39 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 40 },
    id: undefined
  },
  Document {
    pageContent: 'Text Splitter',
    metadata: { source: './data/knowledge.json', line: 41 },
    id: undefined
  },
  Document {
    pageContent: 'AI 应用开发',
    metadata: { source: './data/knowledge.json', line: 42 },
    id: undefined
  },
  Document {
    pageContent: '文本切分器将长文本分割成较小的片段，可为相邻片段设置重叠内容。',
    metadata: { source: './data/knowledge.json', line: 43 },
    id: undefined
  },
  Document {
    pageContent: '初级',
    metadata: { source: './data/knowledge.json', line: 44 },
    id: undefined
  },
  Document {
    pageContent: 'RAG',
    metadata: { source: './data/knowledge.json', line: 45 },
    id: undefined
  },
  Document {
    pageContent: 'AI 应用开发',
    metadata: { source: './data/knowledge.json', line: 46 },
    id: undefined
  },
  Document {
    pageContent: '检索增强生成先检索与问题相关的资料，再将资料作为上下文提供给语言模型。',
    metadata: { source: './data/knowledge.json', line: 47 },
    id: undefined
  },
  Document {
    pageContent: '中级',
    metadata: { source: './data/knowledge.json', line: 48 },
    id: undefined
  }
]
*/
