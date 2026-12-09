import { model } from "./01-model.mts";

const response = await model.invoke(`
    分析以下工单，以 JSON 格式返回。

    字段：title、module、priority。

    支付服务出现大量 500 错误，需要紧急处理。

   今天上午支付服务出现大量 500 错误，
   影响用户下单，需要紧急处理。
`);

console.log(response.content);

/**
{"title":"支付服务出现大量500错误，影响用户下单","module":"支付服务","priority":"紧急"}
 */
