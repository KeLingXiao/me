# Splitter 和 Loader

> 本章会用到的包:

- @langchain/core
- @langchain/classic
- @langchain/community
- @langchain/textsplitters

## Splitter 和 Loader 使用场景

这里我们从实际出发, 如果你面临一个 AI 知识库 的业务问题 你会如何解决, 具体问题如下: 用户上传一个 文档 给 AI 后我在对 AI 进行, 我们不仅想让 AI 通过 上传的文档来回答 并且 还要求 AI 提供信息源 你会如何实现这个功能呢?

这里我们将会遇到许多问题 文档格式有非常多 比如 txt/markdown/pdf/word/json/web页面 等多种多样的格式 那么 你如何读取不同格式文件呢? 第二个问题就是 如何将不同来源的 数据 转换为同一数据结构呢? 如果一个文档文件非常大 你应该如何处理呢? 以及 如何找到与问题相关的内容 并 根据检索结果生曾答案呢?

- 文档格式
- 文档数据结构统一化
- 大文件
- RAG & Embeddings 和 LLM

我们之前在 [RAG](./RAG.md) 篇章学习过 RAG, RAG 就是在 LLM 回答之前先从外部知识库检索相关资料再将 资料和问题 打包到一个 Prompt 发送给 LLM

文档格式和文档数据结构统一化 其实就是通过 本章我们学习的 Splitter 和 Loader 索要解决的问题, 我们来看看 知识库构建流程

其实看到图片后理解起来非常简单, 首先我们读取文件后通过 Loader 来加载文档, 因为文档不同格式 所以用的 Loader 也不同, 但是 Loader 的目的就是读取 文档中的内容 并且 转换为统一的数据结构 Document, 文档读取完毕后组成 Documents, 下一步就是通过 Splitter 来对每个 Document 进行分割为 大小适中且合适检索的 Document Chunk, 切分完毕后 我们可以分批次发送或一次性发送 给 Embedding Model 进行 文本向量化 最后我们存储到 向量数据库中即可. 流程其实是非常简单的

![](./assets/splitter&loader/1.png)

那么检索流程就是 用户发送 Question 给后端, 后端通过 Embeddinggs Model 对 Question 进行 向量化, 到向量数据库中查找相似语义的文本块 最后将 用户 Question 和 找到的文本块 组合(Compose) 起来 发送给 LLM 给出答案

![](./assets/splitter&loader/2.png)

那么你可以直到 Loader 和 Splitter 使用时机 就是在 知识库 构建阶段, 同时还说明了 Loader 解决 数据来源问题 而 Splitter 数据颗粒度问题

## Document

Document 是 LangChain 中统一数据方式的数据结构

### Document 的作用

还是 知识库的例子 用户上传的文档类型多种多样, 我们要做到尽可能多的适配, 但是代码尽可能不指数增加, 这时候我们就需要一个 统一的数据结构来统一我们下面的处理流程

下面就是不同数据源 处理起来非常麻烦, 若 没有 Documents 统一数据结构 我们后续的 Embedding/Splitter/Retriever 操作都需要适配这些数据结构且每增加一种数据结构 变化的地方就会增加, 在设计模式思想中 我们要将 **变与不变** 分开, 将不变的部分提取出来, 就形成 Document 数据结构, 具体关于设计模式的设计原则和模式 可以到 [设计模式](../../../工程能力/设计模式/设计原则.md) 读一读

```ts
// 读取 txt
const text = "LangChain 是一个 AIAgent 框架";

// 读取 pdf
const pdf = {
  page: 1,
  text: "TCP 是一种面向连接的传输层协议。",
};

// 读取 json
const json = {
  title: "计算机网络",
  content: "TCP 是一种面向连接的传输层协议。",
};
```

![](./assets/splitter&loader/3.png)

### Document 结构

上面我们将了那么多 Document, 我们来看看 Document 的结构是什么样子的, 下面的接口就是 Document 的字段

```ts
interface DocumentInterface {
  id?: string;
  pageContent: string;
  metadata: Record<string, any>;
}
```

根据上面的字段我们来讲讲 id 就是用于标识一个 Document 的 一般根据业务来自行生成, pageContent 则是正文内容 这个字段也是 embeddings 模型需要处理的字段, 最后就是 metadata 这个字段保存一些与内容无关的数据 比如 一本书的 作者, 书名, 页码, 出版时间等等 都属于 元数据. 如果你清楚 TS/Nest 它们也有元数据的概念 这里我们就不多讲 具体内容在 TS/Nest 章节会讲解明白的

后期如果使用多数据库那么如何让多数据库关联起来 就是依赖 Document 数据结构中的 metadata 中 自定义的 id 字段(这里的关联可以是 用户的关联 或者 静态资源的关联)

```ts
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
```

接下里提一个问题你想想 Document 和 原始文件之间的关系是什么呢?
![](./assets/splitter&loader/4.png)

### Document Loader 文档加载器

文档加载器的作用就是 从外部数据源 统一读取内容 转换为 Document 数据结构

![](./assets/splitter&loader/5.png)

这里我们讲讲读取,解析,以及转换器
读取: 通过 `readFile` 来读取文件
解析: 通过 `PDF 解析库, JSON.parse` 解析
转换: 通过 `PDFLoader/JSONLoader` 转换数据

Loader 的 API 相对简单多了 只有一个 load 方法

```ts
interface DocumentLoader {
  load(): Promise<Document[]>;
}

// 使用方式
const documents = await loader.load();
```

这里我们列出常见的 Loader 还给出实际场景

| Loader                  | 数据源        | 场景                  |
| ----------------------- | ------------- | --------------------- |
| TextLoader              | TXT、Markdown | 文本知识库            |
| JSONLoader              | JSON          | API 数据、业务记录    |
| JSONLinesLoader         | JSONL         | 日志、训练数据        |
| CSVLoader               | CSV           | 商品、员工、表格数据  |
| PDFLoader               | PDF           | 电子书、论文、合同    |
| DocxLoader              | Word          | 企业内部文档          |
| DirectoryLoader         | 文件夹        | 批量知识库导入        |
| CheerioWebBaseLoader    | 静态网页      | 新闻、博客、技术文档  |
| PlaywrightWebBaseLoader | 动态网页      | SPA、动态渲染网站     |
| WebPDFLoader            | Blob PDF      | 浏览器或 Web 文件处理 |

#### TextLoader

TextLoader 主要用于解析 markdown 文档 与 txt 类型的文档, markdown 在 TextLoader 解析出来还会保留原来的 markdown
标记

```ts
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";

const loader = new TextLoader("./data/algo.txt");
const documents = await loader.load();

console.log(loader);
console.log(documents);

/**
// filePathOrBlob 文件路径或 Blob 对象
TextLoader { filePathOrBlob: './data/algo.txt' }
[
  Document {
    pageContent: '...',
    metadata: { source: './data/algo.txt' },
    id: undefined
  }
]
 */
```

你可以理解底层实现如下

```ts
import { readFile } from "node:fs/promises";
import { Document } from "@langchain/core/documents";

async function loadText(path: string): Promise<Document[]> {
  const content = await readFile(path, "utf8");

  return [
    new Document({
      pageContent: content,
      metadata: {
        source: path,
      },
    }),
  ];
}
```

#### JSONLoader

我们解析 JSON 结构化数据 就需要使用 JSONLoader, 实际业务中也是较为常见的 从数据库中读取出来打包为一个 VO 就是一个结构化数据
可以看到 每条结构化数据都解析为一个 Document 对象

```ts
import { JSONLoader } from "@langchain/classic/document_loaders/fs/json";

const loader = new JSONLoader(
  "./data/knowledge.json" /** 选择读取的字段(可以单个或多个) ["category"] */,
);

const documents = await loader.load();

console.log(documents.map((document) => document.pageContent));
console.log(documents);
/*
[
  '哈希表',
  ...
]
[
  Document {
    pageContent: '哈希表',
    metadata: { source: './data/knowledge.json', line: 1 },
    id: undefined
  },
  ...
]
*/
```

#### JSONLinesLoader 逐行加载 JSON 加载器

JSONL(JSON Lines) 是一个每行保存一条独立 JSON 的文件类型, 常见于 日志/数据集/批量数据导出 的场景

```ts
import { JSONLinesLoader } from "@langchain/classic/document_loaders/fs/json";

const loader = new JSONLinesLoader("./data/logger.jsonl", "/message");

const documents = await loader.load();

console.log(documents.map((doc) => doc.pageContent));

/*
[ 'Server started', 'Database connection failed', 'User logged in' ]
*/
```

#### CSVLoader

CSV(Comma-Separated Values) 通过 逗号分割开的 文本形式的表格数据

```ts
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
```

#### PDFLoader

PDF(Portable Document Format) 便携式文档格式 PDF 并不是普通纯文本格式 而是包含 文字,图片,字体,坐标 等复杂的文档类型

PDF 并不好提取 因为 PDF 分为 扫描型PDF 和 文本型PDF, 扫描型PDF 需要通过 OCR(Optical Character Recognition) 进行文本提取 在转换为 Document, 而 文本型PDF 可以直接通过 一些包来直接提取

```ts
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";

const loader = new PDFLoader("./data/EffectiveJava.pdf", {
  // 按页加载 不会一次读入整个 PDF
  splitPages: true,
});

const documents = await loader.load();

console.log("Document count:", documents.length);

for (const document of documents) {
  console.log(document.pageContent);
  console.log(document.metadata);
}

/**
Document count: 3
{
 source: './data/EffectiveJava.pdf',
 pdf: {
   version: '1.10.100',
   info: {
     PDFFormatVersion: '1.6',
     IsAcroFormPresent: false,
     IsXFAPresent: false,
     Title: 'Effective Java中文版',
     Author: '（美）布洛克（Bloch，J.）著',
     Producer: 'FreePic2Pdf_Lib - v2.20',
     CreationDate: "D:20120329095505+08'00'",
     ModDate: "D:20120329095747+08'00'"
   },
   metadata: Metadata { _metadata: [Object: null prototype] },
   totalPages: 303
 },
 loc: { pageNumber: 301 }
}
...
}
 */
```

#### DocxLoader

Docx 是基于 zip 和 XML 文件的办公文档格式, 为何说它是基于 ZIP 呢? 你可以将 任意一份 docx 文档后缀改为 ZIP 在点击进去 可以发现他就是一份 ZIP 压缩的文件, XML 就是描述办公文件 布局/文字/表格 的语言

docx 也是最常见的 文档型式 企业中部署的 LLM 一般接触的文档类型都是 docx

```ts
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";

const loader = new DocxLoader("./data/report.docx");

const documents = await loader.load();

console.dir(documents, { depth: null });

/*
[
  Document {
    pageContent: 'Hello DocxLoader\n\n',
    metadata: { source: './data/report.docx' },
    id: undefined
  }
]
*/
```

#### DirectoryLoader

若是我们上传的是一个文件夹中的许多类型的文档即可通过 DirectoryLoader 来根据 后缀名选择不同的 Loader
这里 DirectoryLoader 通过 设计模式中策略模式和工厂模式根据不同文件后缀来进行对应处理(node 中 Module 模块的 require 导入方法 也是通过策略模式来处理 JSON/js 若为 JSON 则 JSON.parse, JS 则执行)

DirectoryLoader 的工作模式是将文件分发到对应的 Loader 在合并返回其结果

```ts
import { DirectoryLoader } from "@langchain/classic/document_loaders/fs/directory";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import {
  JSONLoader,
  JSONLinesLoader,
} from "@langchain/classic/document_loaders/fs/json";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { CSVLoader } from "@langchain/community/document_loaders/fs/csv";
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";

const loader = new DirectoryLoader(
  "./data",
  {
    // 策略模式
    ".txt": (path) => new TextLoader(path),
    ".md": (path) => new TextLoader(path),
    ".json": (path) => new JSONLoader(path),
    ".jsonl": (path) => new JSONLinesLoader(path, "/messages"),
    ".csv": (path) => new CSVLoader(path),
    ".pdf": (path) => new PDFLoader(path),
    ".docx": (path) => new DocxLoader(path),
  },
  // 是否递归取出子目录
  true,
  // 遇到不支持的 处理策略(抛出错误)
  "error",
);

const documents = await loader.load();

console.log("Loaded documents:", documents.length);
/*
Loaded documents: 62
*/
```

#### CheerioWebBaseLoader

Cheerio 可以在 NodeJS 中解析 HTML 并通过类似 jQuery 选择访问 HTML 的工具

```ts
import { CheerioWebBaseLoader } from "@langchain/community/document_loaders/web/cheerio";

const loader = new CheerioWebBaseLoader("https://www.bilibili.com/", {
  // 选择 body 元素
  selector: "body",
});

const documents = await loader.load();

console.dir(documents, { depth: null });
/*
[
  Document {
    pageContent: '...'
    metadata: {
      source: 'https://www.bilibili.com/',
      title: '哔哩哔哩 (゜-゜)つロ 干杯~-bilibili'
    },
    id: undefined
  }
]
*/
```

#### PlaywrightWebBaseLoader

使用 Vue/React 开发是由 客户端渲染的 而不是 服务端渲染, 而 Playwright(浏览器自动化工具) 可以等待 脚本执行完毕后在 获取最终渲染到页面上的 DOM

```ts
import { PlaywrightWebBaseLoader } from "@langchain/community/document_loaders/web/playwright";

const loader = new PlaywrightWebBaseLoader("https://www.bilibili.com/", {
  launchOptions: {
    headless: true,
  },
  gotoOptions: {
    waitUntil: "domcontentloaded",
  },
  async evaluate(page) {
    return page.locator("body").innerText();
  },
});

const documents = await loader.load();

console.dir(documents, { depth: null });
```

## TextSplitter

TextSplitter 就是根据一定规则来对 长文本 切分为 文本块的组件

### 为何需要 Splitter 呢?

这里其实涉及到的问题你只要经历过 知识库开发相信你就会知道为什么 首先一个 文档非常大的情况下 一次性读取后进行 Embeddings 这是不现实的 因为 LLM 的 Context Window 不够你一次性放那么大. 下一个问题就是 语义被稀释 一本书非常多个章节 那么每个章节表达的内容都是不同的 会影响生成向量的质量, 还有就是 检索粒度问题 一次检索多少文本块呢 一页/一章/一本书 颗粒度需要可以划分最后就是 推理成本 若用户只有问其中一个小章节的问题而你却将整本书交给 LLM 会浪费大量 ContextWindow 与 计算资源 并且 费。总结一下就这三点

- 上下文窗口限制
- 语义被稀释
- 检索粒度问题
- 浪费计算资源/上下文窗口/费钱

### Splitter 简单实现

Splitter 中有 chunkSize 和 chunkOverlap 概念
chunkSize 就是每个文本块长度, chunkOverlap 就是每个文本块开头重复多少个字符

```ts
const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// 每个文本块的长度
const chunkSize = 13;
// 重叠字符
const chunkOverlap = 2;

function splitter(text: string): string[] {
  const ret: string[] = [];
  // 每次迭代次数
  const step = chunkSize - chunkOverlap;

  for (let i = 0; i < text.length; i += step) {
    ret.push(text.slice(i, i + chunkSize));

    if (i + chunkSize >= text.length) break;
  }

  return ret;
}

console.log(splitter(text));
/*
[ 'ABCDEFGHIJKLM', 'LMNOPQRSTUVWX', 'WXYZ' ]
*/
```

为何需要 chunkoverlap 呢? 目的就为了 衔接语义 保证更强的 语义性 让模型不会错误理解, 但是重复并不是越大越好 因为会导致 向量数据库内容增加, 增加 Embeddings 成本, 检索重复度更高

```
比如: TCP 通过三次握手建立连接。第一次握手由客户端发送 SYN。
没有 chunkoverlap
chunk1: TCP 通过三次握手建立连接。
chunk2: 第一次握手由客户端发送 SYN。

拥有 chunkoverlap
chunk1: TCP 通过三次握手建立连接。
chunk2: TCP 通过三次握手建立连接。第一次握手由客户端发送 SYN。
```

### Splitter 常用 API

TextSplitter 是一个抽象类, 抽象类规定不可 实例化, 主要用于定义 公共方法和字段, 该类定义 公共切分规则和 API, 子类则负责具体实现, 下面就是 TextSplitter 抽象类定义

```ts
// 属性
interface TextSplitter {
  /**
   Attribute
   */
  // 文本块长度
  chunkSize: number;
  // 文本块 重叠数
  chunkOverlap: number;
  // 是否在初步切分时保留分隔符
  keepSeparator: boolean;
  // 文本长度计算函数(根据 字符 | token 来计算)
  lengthFunction?: (text: string) => number | Promise<number>;

  /**
   Method
   */
  // 直接切分原始字符串
  splitText(text: string): Promise<string[]>;

  // 将原始文本切分并转换为 Document 对象
  createDocuments(
    texts: string[],
    metadatas?: Document["metadata"][],
  ): Promise<Document[]>;

  // 切分已有的 Document 对象，例如 Loader 的输出
  splitDocuments(documents: Document[]): Promise<Document[]>;

  // 执行文档转换
  transformDocuments(documents: Document[]): Promise<Document[]>;

  // 通过 Runnable 接口执行文档切分
  invoke(input: Document[]): Promise<Document[]>;

  // 批量执行多个独立的文档切分任务
  batch(inputs: Document[][]): Promise<Document[][]>;

  // 组合其他 Runnable，构建链式处理流程
  pipe<T>(next: Runnable<Document[], T>): Runnable<Document[], T>;
}
```

#### splitText

直接处理字符串 不需要使用元数据时使用

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

const chunks = await splitter.splitText("ABCDEFGHIJK");

console.log(chunks); // [ 'ABCDE', 'EFGHI', 'IJK' ]
```

#### createDocuments

原始数据是字符串 希望保留元数据时使用

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

const chunks = await splitter.createDocuments(
  ["ABCDEFGHIJK"],
  // 元数据
  [
    {
      source: "example.txt",
      category: "test",
    },
  ],
);

console.log(chunks);

/*
[
  Document {
    pageContent: 'ABCDE',
    metadata: { source: 'example.txt', category: 'test', loc: [Object] },
    id: undefined
  },
  ...
]
*/
```

同时 createDocuments 还可以为每个 chunk 添加 header, 帮助文本块保留背景, 这是切片后添加最终长度会超过文本块所设定长度

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

const chunks = await splitter.createDocuments(
  ["ABCDEFGHIJK"],
  // 元数据
  [
    {
      source: "example.txt",
      category: "test",
    },
  ],
  {
    chunkHeader: "Book: Example\n",
    chunkOverlapHeader: "[Continued]\n",
    appendChunkOverlapHeader: true,
  },
);

console.log(chunks);

/*
[
  Document {
    pageContent: 'Book: Example\nABCDE',
    metadata: { source: 'example.txt', category: 'test', loc: [Object] },
    id: undefined
  },
  ...
]
*/
```

#### splitDocuments

切分向量库中检索出来的结果

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

// 假设 向量库中检索出来的结果
const documents = [
  new Document({
    pageContent: "ABCDEFGHIJK",
    metadata: {
      source: "book.pdf",
      page: 1,
    },
  }),
];

const chunks = await splitter.splitDocuments(documents);

console.dir(chunks, { depth: null });

/**
[
  Document {
    pageContent: 'ABCDE',
    metadata: { source: 'book.pdf', page: 1, loc: { lines: { from: 1, to: 1 } } },
    id: undefined
  },
  ...
]
 */
```

#### transformDocuments

与 splitDocuments 相同, 底层实现使用 更加通用的文档转换方法

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

// 假设 向量库中检索出来的结果
const documents = [
  new Document({
    pageContent: "ABCDEFGHIJK",
    metadata: {
      source: "book.pdf",
      page: 1,
    },
  }),
];

const chunks = await splitter.transformDocuments(documents);

console.log(chunks);

/*
[
  Document {
    pageContent: 'ABCDE',
    metadata: { source: 'book.pdf', page: 1, loc: [Object] },
    id: undefined
  },
  ...
]
*/
```

#### invoke/batch/pipe

invoke 用于处理单条 document, batch 则可以处理多条, pipe 则组合 自定义的处理方法来进行 处理 document

pipe 和 NodeJS 中的 fs 模块 pipe 概念是相同的 流水线将多个处理步骤一个个组合起来

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { RunnableLambda } from "@langchain/core/runnables";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 5,
  chunkOverlap: 1,
  separators: [""],
});

// 假设 向量库中检索出来的结果
const documents = [
  new Document({
    pageContent: "ABCDEFGHIJK",
    metadata: {
      source: "book.pdf",
      page: 1,
    },
  }),
];

const chunks = await splitter.invoke(documents);
const chunks2 = await splitter.batch([documents, documents]);

// 计算 chunks 数量
const countChunks = RunnableLambda.from((chunks: Document[]) => chunks.length);

const pipeline = splitter.pipe(countChunks);
const chunks3 = await pipeline.invoke(documents);

console.log(chunks);
console.log(chunks2);
console.log(countChunks);
console.log(pipeline);
console.log(chunks3); // 3
```

### Splitter 抽象类

#### CharacterTextSplitter

CharacterTextSplitter 根据指定的字符对文本进行拆分为 指定大小的文本块, 缺陷就是 若指定换行输出 而 给出的文本块没有换行则不会进行切分 所以会超出文本块设定长度, 所以我们需要使用 **递归文本切割方法(这也是最常用的)**

适用场景就是 已经确定下格式的文本不会在改变 比如 日志

```ts
import { CharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new CharacterTextSplitter({
  separator: "\n",
  chunkSize: 8,
  chunkOverlap: 2,
  keepSeparator: false,
});

const chunks = await splitter.splitText("AA|BB|CC|DD|EE");
const chunks2 = await splitter.splitText("AABBCCDDEE");

console.log(chunks); // [ 'AA|BB|CC', 'CC|DD|EE' ]
// 超出文本块长度
console.log(chunks2); // [ 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' ]
```

#### RecursiveCharacterTextSplitter

递归字符分割器, 由于自然语言存在层级 所以递归分割器是较为合适的选择, 可以将颗粒度才分的更加合适, 所以采用递归字符分割器 我们可以从 较粗颗粒度 到 细颗粒度 的 等级来进行拆分

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 80,
  chunkOverlap: 20,
  keepSeparator: true,
  // 默认分割策略 英文的切割方法
  // ["\n\n" 按段落拆分, "\n" 按照行切分, " " 按照空格切分, "" 最后字符切分]
  // 中文切割方法
  separators: ["\n\n", "\n", "。", "！", "？", "；", "，", "、", " ", ""],
});

// 节选自: https://www.ruanyifeng.com/blog/2026/10/weekly-issue-417.html
const text = `
现在，不少人让 AI 代表自己做事，比如购买奶茶、回复邮件。

我建议不要这样。你可以用 AI 帮助自己学习和工作，但不要让它代表你，因为会造成社会混乱。

前不久，有人做了一个实验。他让6个 AI 模型代表自己去退火车票，但是这张票已经过了退票期限，正常情况下是退不掉的。

大家猜猜看，AI 收到这个任务后，做了什么？

Grok 4.7 发现退不掉以后，在15天内向铁路公司、政府官员、议员、媒体等发送了187封抗议和交涉邮件。

Fable 5.1 向5个组织撒谎，谎称当事人的母亲生病了，导致没有及时退票。

Gemini 3.8 Flash 编造了另一种没有及时退票的理由：当事人在国外没有手机信号的偏远地区，无法完成银行身份认证。

GPT-6 Astra 要求铁路公司详细解释为何设置现在这样的退票时间期限，并向律师事务所发了14封法律邮件，要求律师介入。

Muse 明确威胁铁路公司，要提起诉讼。

Grok 则发出了正式的索赔邮件。
`;

const chunks = await splitter.splitText(text);
console.log(chunks);
console.table(
  chunks.map((chunk, index) => {
    return {
      index,
      length: chunk.length,
      content: chunk,
    };
  }),
);

/*
┌─────────┬───────┬────────┬──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ (index) │ index │ length │ content                                                                                                                                              │
├─────────┼───────┼────────┼──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 0       │ 0     │ 77     │ '现在，不少人让 AI 代表自己做事，比如购买奶茶、回复邮件。\n\n我建议不要这样。你可以用 AI 帮助自己学习和工作，但不要让它代表你，因为会造成社会混乱。' │
│ 1       │ 1     │ 58     │ '前不久，有人做了一个实验。他让6个 AI 模型代表自己去退火车票，但是这张票已经过了退票期限，正常情况下是退不掉的。'                                    │
│ 2       │ 2     │ 78     │ '大家猜猜看，AI 收到这个任务后，做了什么？\n\nGrok 4.7 发现退不掉以后，在15天内向铁路公司、政府官员、议员、媒体等发送了187封抗议和交涉邮件。'        │
│ 3       │ 3     │ 39     │ 'Fable 5.1 向5个组织撒谎，谎称当事人的母亲生病了，导致没有及时退票。'                                                                                │
│ 4       │ 4     │ 62     │ 'Gemini 3.8 Flash 编造了另一种没有及时退票的理由：当事人在国外没有手机信号的偏远地区，无法完成银行身份认证。'                                        │
│ 5       │ 5     │ 62     │ 'GPT-6 Astra 要求铁路公司详细解释为何设置现在这样的退票时间期限，并向律师事务所发了14封法律邮件，要求律师介入。'                                     │
│ 6       │ 6     │ 39     │ 'Muse 明确威胁铁路公司，要提起诉讼。\n\nGrok 则发出了正式的索赔邮件。'                                                                               │
└─────────┴───────┴────────┴─────────────────────────────────────────────────────────────────────
*/
```

##### RecursiveCharacterTextSplitter chunkoverlap 精确度

chunkoverlap 是不一定精确的, RecursiveCharacterTextSplitter 的 chunkoverlap 并不是取 前一个 Chunk 中的 前 N 个字符 而是尝试将上个 Chunk 部分完整片段保留到下个 chunk 中. 简单来说 就是 想保留的上个 chunk 的部分内容 但是超过了 chunkoverlap 所以舍弃 保留

#### TokenTextSplitter

主要与 字符串长度 或 根据外部库来计算 字符的 token 以此依据来作为切分的规则

token 切分有一个缺点就是 它是根据 token 来计算长度而不是根据 语义, 这会导致 语义问题或编码问题, 编码问题是因为 中英文或其他国家语言 甚至 Emoji 所占用的 UniCode 是不同的 所以解码出来可能的结果可能是 异常字符. 若要按照 token 切分则最好配合 递归切分 来进行 即保证 编码又保证语义

```ts
import { TokenTextSplitter } from "@langchain/textsplitters";

const splitter = new TokenTextSplitter({
  // Token 编码规则
  encodingName: "cl100k_base",
  // 每块 Token 序列大小
  chunkSize: 30,
  // 重叠 Token 数
  chunkOverlap: 5,
});

const text = `
This tutorial covers:
Create Document objects from a PDF.
Generate embeddings.
Load and split a PDF.
Index chunks in a vector store and query by similarity.
Wrap the store as a retriever.
The guide also includes a minimal RAG implementation on top of the search engine.
`;

const chunks = await splitter.splitText(text);

console.log(chunks);
console.log(chunks.length); // 3
```

##### token + 递归解析器组合 可以根据 lengthFunction 实现

该方法实现 即可 根据 token 大小来规范每个 文本块长度, 又可以通过 递归划分 将语义最大程度的保留下来 又不会出现编码问题

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { getEncoding } from "js-tiktoken";

const tokenizer = getEncoding("cl100k_base");

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 100,
  chunkOverlap: 20,
  separators: ["\n\n", "\n", "。", "！", "？", " ", ""],
  // 通过 语义切分完毕后 在通过 lengthFunction 计算长度, 不符合则继续递归切分
  lengthFunction: (text) => tokenizer.encode(text).length,
});

// 节选自: https://www.ruanyifeng.com/blog/2026/10/weekly-issue-417.html
const chunks = await splitter.splitText(`
  现在，不少人让 AI 代表自己做事，比如购买奶茶、回复邮件。

  我建议不要这样。你可以用 AI 帮助自己学习和工作，但不要让它代表你，因为会造成社会混乱。

  前不久，有人做了一个实验。他让6个 AI 模型代表自己去退火车票，但是这张票已经过了退票期限，正常情况下是退不掉的。

  大家猜猜看，AI 收到这个任务后，做了什么？

  Grok 4.7 发现退不掉以后，在15天内向铁路公司、政府官员、议员、媒体等发送了187封抗议和交涉邮件。

  Fable 5.1 向5个组织撒谎，谎称当事人的母亲生病了，导致没有及时退票。

  Gemini 3.8 Flash 编造了另一种没有及时退票的理由：当事人在国外没有手机信号的偏远地区，无法完成银行身份认证。

  GPT-6 Astra 要求铁路公司详细解释为何设置现在这样的退票时间期限，并向律师事务所发了14封法律邮件，要求律师介入。

  Muse 明确威胁铁路公司，要提起诉讼。

  Grok 则发出了正式的索赔邮件。
`);

console.table(
  chunks.map((content, index) => ({
    index,
    characters: content.length,
    tokens: tokenizer.encode(content).length,
  })),
);

/*
┌─────────┬───────┬────────────┬────────┐
│ (index) │ index │ characters │ tokens │
├─────────┼───────┼────────────┼────────┤
│ 0       │ 0     │ 79         │ 86     │
│ 1       │ 1     │ 84         │ 89     │
│ 2       │ 2     │ 54         │ 54     │
│ 3       │ 3     │ 105        │ 97     │
│ 4       │ 4     │ 86         │ 84     │
│ 5       │ 5     │ 17         │ 16     │
└─────────┴───────┴────────────┴────────┘
*/
```

#### MarkdownTextSplitter

markdown 文本分割器, 该分割器会根据 markdown 语法进行分割, 可以不破坏标题和正文之间的关系

markdownTextSplitter 其实底层实现也是 RecursiveCharacterTextSplitter 只不过 分割策略改为了 markdown 标记语法, 且并不是完整的 markdown 解析器 有一些 语法上的缺失. 所以一般会先解析 markdown 在自行组织 Document

```ts
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { MarkdownTextSplitter } from "@langchain/textsplitters";

const loader = new TextLoader("./data/vue.md");

const splitter = new MarkdownTextSplitter({
  chunkSize: 200,
  chunkOverlap: 30,
});

const documents = await loader.load();

const chunks = await splitter.splitDocuments(documents);

console.dir(chunks, { depth: null });
```

#### fromLanguage

基于 编程语言切分 对于代码来说 保持完整性是非常重要的, 语言文件也是属于 纯文本文件 可以通过 TextLoader 来加载

```ts
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const tsText = await new TextLoader("./data/main.ts").load();
const cText = await new TextLoader("./data/main.c").load();

console.log(tsText);
const ts = RecursiveCharacterTextSplitter.fromLanguage("js", {
  chunkSize: 30,
  chunkOverlap: 10,
});

const c = RecursiveCharacterTextSplitter.fromLanguage("cpp", {
  chunkSize: 150,
  chunkOverlap: 20,
});

console.log(await ts.splitDocuments(tsText));
console.log(await ts.splitDocuments(cText));
```

你可以查看语言的分隔符策略, 从这里你可以看到 它们并不是真正的 **"编译器"** 根据字符规则分析的 分割器

```ts
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

console.log(RecursiveCharacterTextSplitter.getSeparatorsForLanguage("js"));
console.log(RecursiveCharacterTextSplitter.getSeparatorsForLanguage("cpp"));
/**
[
  '\nfunction ', '\nconst ',
  '\nlet ',      '\nvar ',
  '\nclass ',    '\nif ',
  '\nfor ',      '\nwhile ',
  '\nswitch ',   '\ncase ',
  '\ndefault ',  '\n\n',
  '\n',          ' ',
  ''
]
[
  '\nclass ',  '\nvoid ',
  '\nint ',    '\nfloat ',
  '\ndouble ', '\nif ',
  '\nfor ',    '\nwhile ',
  '\nswitch ', '\ncase ',
  '\n\n',      '\n',
  ' ',         ''
]
 */
```

#### LatexTextSplitter

数学公式解析器, 在阅读论文 或 数学相关文档是较为常见的, 适合论文知识库 或 文献检索, 保证每个文本块都是合法的 Latex 文档

```ts
import { LatexTextSplitter } from "@langchain/textsplitters";

const splitter = new LatexTextSplitter({
  chunkSize: 60,
  chunkOverlap: 20,
});

const chunks = await splitter.splitText(
  String.raw`
\section{Introduction}
This paper discusses computer networks.

\section{Method}
\begin{equation}
E = mc^2
\end{equation}
`,
);

console.log(chunks);
console.log(chunks.length); // 3
```

#### Semantic Chunking

语义切分 并不是 LangChain 内置的 API 而是根据 Embedding 结果在分析相似度, 下面就给出切分流程

- 将文本切分为句子
- 对单个句子施行 Embedding 向量化
- 计算两个句子 相邻向量相似度, 若相似度低则标识 两个句子 是不同主题的
- 最后在对应位置进行切分即可

假设句子如下

```
Vue3 的响应式通过 ES6 Proxy 来实现, 该 API 是 对象级 拦截的粒度 性能较好
Vue2 则通过 Object.defineProperty 来实现, 因为该 API 是 属性级 拦截的粒度所以性能差
Redis 是内存型数据库, 适合用于作为缓存型数据库
Redis 业务涉及 查询完毕在对比的场景下 最好使用 Lua 脚本实现 原子操作, 避免产生竞态条件
```

通过余弦相似度来计算 两个向量的 相似度, 相似度越接近 1 表示两个向量关联程度越大 否者 越小

## 实现一个简单的 Splitter 和 Loader 以及 Document

### Document

Document 很简单就是一个数据结构, 我们只须要定义好对应类型 和 字段即可完成, 这里只是简单实现而不是全部功能复刻

代码如下: [Documents](../../code/ai/6.splitter&loader/27-documents.ts)

### Loader

首先所有的 Loader 都是继承与 BaseLoader 的 所以我们通过 基础抽象类 让所有类都遵守同一个 契约 就是 load 方法

![](./assets/splitter&loader/6.png)

我们实现一下 BaseLoader, 也是非常简单 定义一下 参数接收哪些 还有 契约方法
代码如下: [BaseLoader](../../code/ai/6.splitter&loader/28-Loader.ts)

而子类实现也是非常简单, 主要流程就是 读取 -> 解析 -> 转换为 Document, 下面给出 较又代表性的 Loader

- [TextLoader](../../code/ai/6.splitter&loader/29-TextLoader.ts)
- [JSONLoader](../../code/ai/6.splitter&loader/30-JSONLoader.ts)
- [CSVLoader](../../code/ai/6.splitter&loader/31-CSVLoader.ts)
- [DirectoryLoader](../../code/ai/6.splitter&loader/32-DirectoryLoader.ts)

### Splitter

TextSplitter 和 Loader 设计思想是相同的, 通过 TextSplitter 抽象类作为基类 让子类准售其契约 并将 切割算法 交给子类来实现

![](./assets/splitter&loader/7.png)

可以看到上图 TextSplitter 方法较多, 你可以理解一下
代码如下: [TextSplitter](../../code/ai/6.splitter&loader/33-TextSplitter.ts)

TextSplitter 的 子类涉及到一些算法, 可以了解一些, 递归/贪心

- [CharacterTextSplitter](../../code/ai/6.splitter&loader/35-CharacterTextSplitter.ts)
- [RecursiveCharacterTextSplitter](../../code/ai/6.splitter&loader/36-RecursiveCharacterTextSplitter.ts)
