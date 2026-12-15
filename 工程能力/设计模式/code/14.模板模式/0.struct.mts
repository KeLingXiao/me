export type Chunk = {
  text: string;
  vector: number[];
};

export const store: Chunk[] = [];

export function split(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function embed(texts: string[]): Chunk[] {
  return texts.map((text) => ({
    text,
    vector: [text.length], // 模拟向量
  }));
}

export function save(chunks: Chunk[]) {
  store.push(...chunks);
  console.log("存储完成:", chunks.length);
}
