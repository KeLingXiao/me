import { model } from "./01-model.mts";
import { JsonOutputToolsParser } from "@langchain/core/output_parsers/openai_tools";
import { z } from "zod";

const fileSchema = z.object({
  path: z.string().describe("文件路径"),
  content: z.string().describe("完整文件内容"),
});

const modelWithTool = model.bindTools(
  [
    {
      name: "write_file",
      description: "生成待写入文件的路径和内容",
      schema: fileSchema,
    },
  ],
  {
    tool_choice: "auto",
  },
);

const parser = new JsonOutputToolsParser({
  returnId: true,
});

const chain = modelWithTool.pipe(parser);

const stream = await chain.stream("生成一个 TypeScript 实现的 LRU Cache");

for await (const calls of stream) {
  for (const call of calls) {
    console.log(call.args);
  }
}
