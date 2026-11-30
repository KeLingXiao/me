import { getEncoding } from "js-tiktoken";

const tokenizer = getEncoding("cl100k_base");

const text = "你好，LangChain！";

const tokenIds = tokenizer.encode(text);

console.log("UTF-16 length:", text.length);
console.log("UTF-8 bytes:", Buffer.byteLength(text, "utf8"));
console.log("Token count:", tokenIds.length);
console.log("Token IDs:", tokenIds);

console.log("Decoded:", tokenizer.decode(tokenIds));
