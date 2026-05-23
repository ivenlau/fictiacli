import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { readFileSafe, listFiles } from "../utils/file.js";
import { buildCharacterQuickCard } from "../utils/context-extractor.js";

export function createGetChapterContextTool(projectDir: string): AgentTool {
  return {
    name: "get_chapter_context",
    label: "Get Chapter Context",
    description:
      "获取写作指定章节所需的全部上下文：章节大纲、出场角色压缩参考卡、风格指南、前一章正文、世界观相关部分。",
    parameters: Type.Object({
      chapter_number: Type.Number({ description: "章节编号" }),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const chapterNum = String(params.chapter_number).padStart(2, "0");
      const context: Record<string, string | null> = {};

      context.outline = await readFileSafe(
        path.join(projectDir, `outline/chapters/ch${chapterNum}.md`)
      );
      context.styleGuide = await readFileSafe(path.join(projectDir, "style-guide.md"));
      context.artDesign = await readFileSafe(path.join(projectDir, "art-design.md"));
      context.narrativeWeave = await readFileSafe(
        path.join(projectDir, "narrative-weave.md")
      );
      context.worldSetting = await readFileSafe(path.join(projectDir, "world/setting.md"));
      context.worldRules = await readFileSafe(path.join(projectDir, "world/rules.md"));

      // Build character quick cards instead of loading full files
      if (context.outline) {
        const charMatches = context.outline.match(/characters:\s*\[([^\]]*)\]/g);
        if (charMatches) {
          const charNames = new Set<string>();
          for (const match of charMatches) {
            const names = match.match(/"([^"]+)"/g);
            if (names) {
              names.forEach((n) => charNames.add(n.replace(/"/g, "")));
            }
          }

          const charCards: string[] = [];
          const candidates = [
            path.join(projectDir, "characters/protagonist.md"),
            path.join(projectDir, "characters/antagonist.md"),
            ...(await listFiles(path.join(projectDir, "characters/supporting"), {
              extensions: [".md"],
            })),
          ];

          for (const name of charNames) {
            for (const candidate of candidates) {
              const content = await readFileSafe(candidate);
              if (content && content.includes(name)) {
                const card = buildCharacterQuickCard(content, name, params.chapter_number);
                if (card) charCards.push(card);
                break;
              }
            }
          }

          if (charCards.length > 0) {
            context.characters = charCards.join("\n\n---\n\n");
          }
        }
      }

      if (params.chapter_number > 1) {
        const prevNum = String(params.chapter_number - 1).padStart(2, "0");
        const chapterFiles = await listFiles(path.join(projectDir, "chapters"), {
          recursive: true,
          extensions: [".md"],
        });
        const prevChapterFile = chapterFiles.find((f) =>
          f.includes(`ch${prevNum}.md`)
        );
        if (prevChapterFile) {
          context.previousChapter = await readFileSafe(prevChapterFile);
        }
      }

      const summary = Object.entries(context)
        .filter(([, v]) => v !== null)
        .map(([k, v]) => `## ${k}\n\n${v}`)
        .join("\n\n---\n\n");

      return {
        content: [
          {
            type: "text" as const,
            text: summary || "没有找到章节上下文",
          },
        ],
        details: {
          chapter: params.chapter_number,
          filesLoaded: Object.values(context).filter((v) => v !== null).length,
        },
      };
    },
  };
}
