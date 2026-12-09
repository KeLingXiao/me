import env from "../env.ts";
import { ChatOpenAI } from "@langchain/openai";

export const model = new ChatOpenAI({
  model: env.OPENAI_MODEL,
  apiKey: env.OPENAI_KEY,
  configuration: {
    baseURL: env.OPENAI_BASE_API,
  },
  temperature: 0,
});
