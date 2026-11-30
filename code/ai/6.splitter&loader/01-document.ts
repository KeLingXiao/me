import { Document } from "@langchain/core/documents";

const document = new Document({
  id: "algo",
  pageContent: "hashtable 能够在 O(1) 的时间复杂度下查找到一个 目标值",
  metadata: {
    source: "algo.txt",
    title: "数据结构",
    chapter: "hashtable",
    page: 1,
    category: "algo",
    userId: "user-1",
  },
});

console.log(document);
console.log(document.id);
console.log(document.pageContent);
console.log(document.metadata);

/**
 * output
Document {
  pageContent: 'hashtable 能够在 O(1) 的时间复杂度下查找到一个 目标值',
  metadata: {
    source: 'algo.txt',
    title: '数据结构',
    chapter: 'hashtable',
    page: 1,
    category: 'algo',
    userId: 'user-1'
  },
  id: 'algo'
}

algo
hashtable 能够在 O(1) 的时间复杂度下查找到一个 目标值

{
  source: 'algo.txt',
  title: '数据结构',
  chapter: 'hashtable',
  page: 1,
  category: 'algo',
  userId: 'user-1'
}
*/
