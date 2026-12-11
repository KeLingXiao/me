export function parsePartialJSON(text: string) {
  const stack = [];
  let inString = false;
  let escaped = false;

  for (const char of text) {
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === "{") {
      stack.push("}");
    } else if (char === "[") {
      stack.push("]");
    } else if (char === "}" || char === "]") {
      if (stack.pop() !== char) return undefined;
    }
  }

  // 尚未完成的转义符，等待后续数据
  if (escaped) return undefined;
  const completed = text + (inString ? '"' : "") + stack.reverse().join("");

  try {
    return JSON.parse(completed);
  } catch {
    return undefined;
  }
}

// test
console.log(parsePartialJSON('{"title":"支付服务'));

// { title: "支付服务" }

console.log(parsePartialJSON('{"tags":["Redis","MySQL"'));

// { tags: ["Redis", "MySQL"] }
