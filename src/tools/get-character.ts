import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { readFileSafe, listFiles } from "../utils/file.js";
import { buildCharacterQuickCard } from "../utils/context-extractor.js";

export function createGetCharacterTool(projectDir: string): AgentTool {
  return {
    name: "get_character",
    label: "Get Character",
    description:
      "获取指定角色的设定信息。支持两种模式：card（默认，返回压缩参考卡）和 full（返回完整文件）。",
    parameters: Type.Object({
      character_name: Type.String({
        description: "角色名称（中文）",
      }),
      detail_level: Type.Optional(
        Type.Union([Type.Literal("card"), Type.Literal("full")], {
          description: "详情级别：card=压缩参考卡（默认），full=完整文件",
        })
      ),
      chapter_number: Type.Optional(
        Type.Number({
          description: "当前章节号（可选，用于过滤成长弧线）",
        })
      ),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const charDir = path.join(projectDir, "characters");
      const detailLevel = params.detail_level ?? "card";

      const candidates = [
        path.join(charDir, "protagonist.md"),
        path.join(charDir, "antagonist.md"),
        ...(await listFiles(path.join(charDir, "supporting"), {
          extensions: [".md"],
        })),
      ];

      for (const candidate of candidates) {
        const content = await readFileSafe(candidate);
        if (content && content.includes(params.character_name)) {
          const relPath = path.relative(projectDir, candidate).replace(/\\/g, "/");

          if (detailLevel === "full") {
            return {
              content: [{ type: "text" as const, text: content }],
              details: { file: relPath, detail_level: "full" },
            };
          }

          // card mode: build compressed quick card
          const card = buildCharacterQuickCard(
            content,
            params.character_name,
            params.chapter_number
          );
          return {
            content: [{ type: "text" as const, text: card }],
            details: { file: relPath, detail_level: "card" },
          };
        }
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `未找到角色: ${params.character_name}`,
          },
        ],
        details: { error: true },
        isError: true,
      };
    },
  };
}
