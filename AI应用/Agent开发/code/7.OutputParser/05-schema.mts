import { z } from "zod";

export const ticketSchema = z.object({
  // 该字段的意义
  title: z.string().describe("工单标题"),

  // 规定业务模块的取值
  module: z
    .enum(["payment", "account", "order", "other"])
    .describe("所属业务模块"),

  // 优先级 规定
  priority: z.enum(["P0", "P1", "P2"]).describe("P0 紧急、P1 重要、P2 普通"),
});
