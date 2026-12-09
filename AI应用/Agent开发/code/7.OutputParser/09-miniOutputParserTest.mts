import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";
import { MiniStructuredOutputParser } from "./08-StructuredOutputParser.mts";

const parser = MiniStructuredOutputParser.fromZodSchema(ticketSchema);

const response = await model.invoke(`
  提取工单信息：
  支付模块出现大量 500 错误，需要紧急处理。

  ${parser.getFormatInstructions()}
`);

console.log(await parser.parse(response.text));
/*
{ title: '支付模块出现大量 500 错误', module: 'payment', priority: 'P0' }
*/
