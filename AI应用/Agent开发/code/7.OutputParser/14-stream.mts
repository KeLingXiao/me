import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

const parser = StructuredOutputParser.fromZodSchema(ticketSchema);

const stream = await model.stream(`
提取工单信息：支付服务出现异常。

${parser.getFormatInstructions()}
`);

let fullContent = [];

for await (const chunk of stream) {
  fullContent.push(chunk.text);
  process.stdout.write(chunk.text);
}

// 流式结束，解析完整结果
const result = await parser.parse(fullContent.join("")); // join 不能乱使用连接符 因为 你不知道 LLM 输出的内容

console.log("\n解析结果：", result);
