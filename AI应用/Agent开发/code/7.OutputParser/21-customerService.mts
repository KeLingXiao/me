import { model } from "./01-model.mts";
import { z } from "zod";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

const intentSchema = z.object({
  intent: z.enum(["order_query", "refund", "technical_support", "other"]),
  orderId: z.string().nullable(),
});

type Intent = z.infer<typeof intentSchema>;

const parser = StructuredOutputParser.fromZodSchema(intentSchema);

const response = await model.invoke(`
我的订单 A10086 还没发货，我想申请退款
${parser.getFormatInstructions()}
`);

const result = await parser.invoke(response);

const handlers = {
  order_query: (data: Intent) => `进入订单查询：${data.orderId}`,
  refund: (data: Intent) => `进入退款申请：${data.orderId}`,
  technical_support: () => "进入技术支持",
  other: () => "进入普通客服",
};

const handle = handlers[result.intent](result);

console.log(handle);

export {};
