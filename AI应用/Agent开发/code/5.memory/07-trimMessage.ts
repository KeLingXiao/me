import { BaseMessage } from "@langchain/core/messages";
import { countTokens } from "./05-token-truncate.ts";

export type Turn = BaseMessage[];

export function trimTurns(turns: Turn[], maxTokens: number): Turn[] {
  const result: Turn[] = [];
  let remaining = maxTokens;

  for (let i = turns.length - 1; i >= 0; i--) {
    const tokens = countTokens(turns[i]);

    if (tokens > remaining) break;

    result.push(turns[i]);
    remaining -= tokens;
  }

  return result.reverse();
}
