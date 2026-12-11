import { model } from "./01-model.mts";
import { ticketSchema } from "./05-schema.mts";
import { ZodObject } from "zod";

export function withStructuredOutput(model: any, schema: ZodObject) {
  const name = "structured_output";
  const boundModel = model.bindTools(
    [
      {
        name,
        description: "返回符合指定 Schema 的数据",
        schema,
      },
    ],
    {
      tool_choice: "auto",
    },
  );

  return {
    async invoke(input: string) {
      // 1. 调用模型
      const response = await boundModel.invoke(input);

      // 2. 提取工具调用
      const call = response.tool_calls?.find((item: any) => item.name === name);

      if (!call) {
        throw new Error("模型未返回结构化数据");
      }

      // 3. 解析并校验
      return schema.parseAsync(call.args);
    },
  };
}

const structuredModel = withStructuredOutput(model, ticketSchema);

const result = await structuredModel.invoke("支付服务异常，需要紧急处理");

console.log(result);
