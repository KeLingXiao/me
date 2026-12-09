import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

// 根据 Schema 创建解析器
const parser = StructuredOutputParser.fromZodSchema(ticketSchema);

// 根据 Schema 生成格式提示词
const instructions = parser.getFormatInstructions();
console.log(instructions);

const response = await model.invoke(`
  请提取以下工单的信息：

  支付服务出现大量 500 错误，需要紧急处理。

  ${instructions}
`);

// 校验与转换数据结构
const result = await parser.parse(response.text);
// { title: '支付服务出现大量500错误', module: '支付服务', priority: '高' }

console.log(result);

/*
{ title: '支付服务出现大量 500 错误', module: 'payment', priority: 'P0' }
*/
