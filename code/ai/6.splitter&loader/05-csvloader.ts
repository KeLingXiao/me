import { CSVLoader } from "@langchain/community/document_loaders/fs/csv";

const loader = new CSVLoader("./data/knowledge.csv", {
  // 指定加载字段
  // column: "description",
  // 分隔符
  separator: ",",
});

const documents = await loader.load();

console.dir(documents, { depth: null });

/**
[
  Document {
    pageContent: 'id: 1\n' +
      'title: 哈希表\n' +
      'category: 数据结构\n' +
      'content: 哈希表通过哈希函数将键映射到桶，平均查询时间复杂度为 O(1)。\n' +
      'level: 初级',
    metadata: { source: './data/knowledge.csv', line: 1 },
    id: undefined
  },
  ...
]
 */
