import { model } from "./01-model.mts";
import { JsonOutputParser } from "@langchain/core/output_parsers";

const chain = model.pipe(new JsonOutputParser());

const stream = await chain.stream(`
 请以 JSON 格式返回工单信息。
 字段：title、module、priority。

 支付服务出现异常，需要紧急处理。
`);

for await (const partial of stream) {
  console.log(partial);
}
