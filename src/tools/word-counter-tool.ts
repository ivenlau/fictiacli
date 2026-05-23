import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import { countWords, formatWordCount } from "../utils/word-counter.js";

export function createWordCounterTool(): AgentTool {
  return {
    name: "count_words",
    label: "Count Words",
    description: "统计文本的字数。中文字符每个计1字，英文单词每个计1词。",
    parameters: Type.Object({
      text: Type.String({ description: "要统计字数的文本" }),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const count = countWords(params.text);
      return {
        content: [
          {
            type: "text" as const,
            text: `字数: ${formatWordCount(count)} (${count}字)`,
          },
        ],
        details: { count },
      };
    },
  };
}
