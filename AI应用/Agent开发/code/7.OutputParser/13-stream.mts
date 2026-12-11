import { model } from "./01-model.mts";

const stream = await model.stream("介绍一下 Redis 的缓存机制");

for await (const chunk of stream) {
  process.stdout.write(chunk.text);
}
