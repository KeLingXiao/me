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
