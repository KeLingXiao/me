const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// 每个文本块的长度
const chunkSize = 13;
// 重叠字符
const chunkOverlap = 2;

function splitter(text: string): string[] {
  const ret: string[] = [];
  // 每次迭代次数
  const step = chunkSize - chunkOverlap;

  for (let i = 0; i < text.length; i += step) {
    ret.push(text.slice(i, i + chunkSize));

    if (i + chunkSize >= text.length) break;
  }

  return ret;
}

console.log(splitter(text));
