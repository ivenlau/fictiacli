import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { readFileSafe } from "../utils/file.js";

export function createStyleValidatorTool(projectDir: string): AgentTool {
  return {
    name: "validate_style",
    label: "Validate Style",
    description:
      "校验文本是否符合 style-guide.md 中定义的风格规范。返回校验结果和偏差提示。",
    parameters: Type.Object({
      text: Type.String({ description: "要校验的文本" }),
      dimension: Type.Optional(
        Type.String({
          description:
            "校验维度：'sentence_length', 'dialogue', 'pacing', 'all'。默认 'all'。",
        })
      ),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const styleContent = await readFileSafe(
        path.join(projectDir, "style-guide.md")
      );
      if (!styleContent) {
        return {
          content: [
            { type: "text" as const, text: "style-guide.md 尚未创建，无法校验" },
          ],
          details: { error: true },
          isError: true,
        };
      }

      const issues: string[] = [];
      const text = params.text;
      const dimension = params.dimension ?? "all";

      if (dimension === "all" || dimension === "sentence_length") {
        const sentences = text.split(/[。！？.!?]/).filter((s: string) => s.trim().length > 0);
        const longSentences = sentences.filter((s: string) => s.length > 80);
        if (longSentences.length > sentences.length * 0.3) {
          issues.push(
            `句式偏长：${longSentences.length}/${sentences.length} 个句子超过80字`
          );
        }
      }

      if (dimension === "all" || dimension === "pacing") {
        const paragraphs = text.split(/\n\n+/).filter((p: string) => p.trim().length > 0);
        const longParagraphs = paragraphs.filter((p: string) => p.length > 500);
        if (longParagraphs.length > 0) {
          issues.push(`${longParagraphs.length} 个段落超过500字，可能影响节奏`);
        }
      }

      if (dimension === "all" || dimension === "dialogue") {
        const dialogueMatches = text.match(/["「」""''][^"「」""'']*["「」""'']/g);
        const dialogueLength = dialogueMatches
          ? dialogueMatches.join("").length
          : 0;
        const dialogueRatio = dialogueLength / text.length;
        if (dialogueRatio < 0.1) {
          issues.push(`对话比例偏低 (${(dialogueRatio * 100).toFixed(1)}%)，可能缺乏互动感`);
        } else if (dialogueRatio > 0.6) {
          issues.push(
            `对话比例偏高 (${(dialogueRatio * 100).toFixed(1)}%)，可能缺乏描写`
          );
        }
      }

      const result =
        issues.length === 0
          ? "风格校验通过，未发现明显偏差"
          : `发现 ${issues.length} 个风格偏差：\n${issues.map((i: string) => `- ${i}`).join("\n")}`;

      return {
        content: [{ type: "text" as const, text: result }],
        details: { issues: issues.length },
      };
    },
  };
}
