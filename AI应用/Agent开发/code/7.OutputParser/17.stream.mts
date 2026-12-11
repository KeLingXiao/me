import { z } from "zod";
import { model } from "./01-model.mts";
import { AIMessageChunk } from "@langchain/core/messages";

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
    tool_choice: "write_file",
  },
);

let fullMessage = new AIMessageChunk("");

const stream = await modelWithTool.stream(
  "生成一个 TypeScript 实现的 LRU Cache，只生成一个文件",
);

for await (const chunk of stream) {
  fullMessage = fullMessage.concat(chunk);

  // 观察实时生成的工具调用参数
  for (const toolChunk of chunk.tool_call_chunks ?? []) {
    process.stdout.write(toolChunk.args ?? "");
  }
}

// 流式输出结束后检查完整参数
for (const chunk of fullMessage.tool_call_chunks ?? []) {
  const raw = chunk.args ?? "";

  const json = raw.split("</think>")[0];

  const args = fileSchema.parse(JSON.parse(json));

  console.log("文件路径:", args.path);
  console.log("文件内容:", args.content);
}
