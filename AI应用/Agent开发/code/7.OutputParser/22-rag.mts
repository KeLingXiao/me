import { z } from "zod";
import { model } from "./01-model.mts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

const answerSchema = z.object({
  answer: z.string().describe("根据资料生成的答案"),
  citations: z.array(z.string()).describe("引用的文档片段 ID"),
  answered: z.boolean().describe("资料是否足以回答问题"),
});

const parser = StructuredOutputParser.fromZodSchema(answerSchema);

// 模拟向量数据库的检索结果
const documents = [
  {
    id: "doc_001",
    content: "员工每年享有 10 天带薪年假。",
  },
  {
    id: "doc_002",
    content: "年假申请需要提前 3 天提交。",
  },
];

const response = await model.invoke(`
  仅根据以下资料回答问题，并返回引用的 ID。
  如果资料不足，answered 返回 false。

  格式:
  ${parser.getFormatInstructions()}
  资料：
  ${JSON.stringify(documents)}

  问题：公司年假有多少天，如何申请？
`);

const result = await parser.invoke(response);

const ids = new Set(documents.map((doc) => doc.id));

result.citations = result.citations.filter((id) => ids.has(id));

console.log(result);
