import { model } from "./01-model.mts";
import { JsonOutputParser } from "@langchain/core/output_parsers";

const parser = new JsonOutputParser();

const response = await model.invoke(`
  提取工单信息，以 JSON 格式返回。
  字段为 title、module、priority。

   支付服务出现大量 500 错误。
`);

const ret = await parser.parse(response.text);

console.log(ret);

/**
{ title: '支付服务出现大量 500 错误', module: '支付服务', priority: '高' }
 */
