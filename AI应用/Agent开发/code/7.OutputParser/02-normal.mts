import { model } from "./01-model.mts";

const response = await model.invoke(`
  请分析以下工单，提取标题、所属模块和优先级。

   今天上午支付服务出现大量 500 错误，
   影响用户下单，需要紧急处理。
`);

console.log(response.content);

/**
- **标题**：支付服务出现大量 500 错误，影响用户下单
- **所属模块**：支付服务 / 支付模块
- **优先级**：紧急（高优先级）
 */
