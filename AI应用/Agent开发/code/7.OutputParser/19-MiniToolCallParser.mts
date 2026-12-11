import { AIMessageChunk } from "@langchain/core/messages";
import { z } from "zod";
import { model } from "./01-model.mts";
import { parsePartialJSON } from "./16-parsePartialJSON.mts";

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

class MiniToolCallParser {
  calls = new Map();

  parse(chunk: AIMessageChunk) {
    for (const item of chunk.tool_call_chunks ?? []) {
      const index = item.index ?? 0;

      const call = this.calls.get(index) ?? {
        name: "",
        id: "",
        args: "",
      };

      call.name += item.name ?? "";
      call.id += item.id ?? "";
      call.args += item.args ?? "";

      this.calls.set(index, call);
    }

    return Array.from(this.calls.values()).map((call) => ({
      name: call.name,
      id: call.id,
      args: parsePartialJSON(call.args),
    }));
  }
}

const parser = new MiniToolCallParser();

const stream = await modelWithTool.stream("生成一个 LRU Cache");

for await (const chunk of stream) {
  const calls = parser.parse(chunk);

  console.log(calls);
}
