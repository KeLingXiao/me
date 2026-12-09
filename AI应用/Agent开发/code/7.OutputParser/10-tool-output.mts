import { z } from "zod";
import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";

// 设定 转换的 JSON 结构
const jsonSchema = z.toJSONSchema(ticketSchema);

const modelWithTool = model.bindTools(
  [
    // 工具描述
    {
      name: "extract_ticket",
      description: "提取用户反馈中的工单信息",
      schema: jsonSchema,
    },
  ],
  {
    // auto 自动选择工具
    tool_choice: "auto",
  },
);

const response = await modelWithTool.invoke(`
  支付服务出现大量 500 错误，需要紧急处理。
`);

console.log(response.tool_calls);

console.log(ticketSchema.parse(response.tool_calls![0].args));

/*
[
  {
    name: 'extract_ticket',
    args: { title: '支付服务出现大量 500 错误', module: 'payment', priority: 'P0' },
    type: 'tool_call',
    id: '01a2593da06b8e0a523a08870e6b76dd'
  }
]
{ title: '支付服务出现大量 500 错误', module: 'payment', priority: 'P0' }
*/
