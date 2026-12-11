import { StructuredOutputParser } from "@langchain/core/output_parsers";
import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";

const parser = StructuredOutputParser.fromZodSchema(ticketSchema);

const structuredModel = model.withStructuredOutput(ticketSchema, {
  // 有带思考连则不能使用 带有深度思考的模型
  // name: "extract_ticket",
  // method: "functionCalling",
  // 思考模型:
  method: "jsonMode",
  // 保留原始信息
  includeRaw: true,
});

// 模型有带思考链则需要声明 返回格式
const result = await structuredModel.invoke(`
  你是一个工单信息提取助手，根据用户描述提取工单信息。

  ${parser.getFormatInstructions()}

  用户描述：
  支付服务出现大量 500 错误，需要紧急处理。
`);

console.log(result);
console.log(result.raw);
console.log(result.parsed);
