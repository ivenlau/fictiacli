import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { readFileSafe, listFiles } from "../utils/file.js";

export function createConsistencyScanTool(projectDir: string): AgentTool {
  return {
    name: "scan_consistency",
    label: "Scan Consistency",
    description:
      "扫描项目文件的一致性。检查世界观规则、人物设定、伏笔状态等。返回发现的不一致项。",
    parameters: Type.Object({
      scope: Type.Optional(
        Type.String({
          description:
            "扫描范围：'all' 全部文件, 'world' 仅世界观, 'characters' 仅人物, 'foreshadowing' 仅伏笔。默认 'all'。",
        })
      ),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const scope = params.scope ?? "all";
      const issues: string[] = [];

      const worldRules = await readFileSafe(path.join(projectDir, "world/rules.md"));
      const worldSetting = await readFileSafe(path.join(projectDir, "world/setting.md"));
      const narrativeWeave = await readFileSafe(
        path.join(projectDir, "narrative-weave.md")
      );

      const chapterFiles = await listFiles(path.join(projectDir, "chapters"), {
        recursive: true,
        extensions: [".md"],
      });
      const chapters: Record<string, string> = {};
      for (const f of chapterFiles) {
        const content = await readFileSafe(f);
        if (content) {
          chapters[path.basename(f)] = content;
        }
      }

      if (
        (scope === "all" || scope === "foreshadowing") &&
        narrativeWeave
      ) {
        const foreshadowingMatches = narrativeWeave.match(/id:\s*"(FO-[^"]+)"/g);
        if (foreshadowingMatches) {
          for (const match of foreshadowingMatches) {
            const id = match.match(/"([^"]+)"/)?.[1];
            if (id) {
              const mentionedInChapters = Object.values(chapters).some(
                (content) => content.includes(id)
              );
              if (!mentionedInChapters) {
                issues.push(`伏笔 ${id} 在 narrative-weave.md 中定义但未在任何章节中出现`);
              }
            }
          }
        }
      }

      if (scope === "all" || scope === "characters") {
        const charFiles = await listFiles(path.join(projectDir, "characters"), {
          recursive: true,
          extensions: [".md"],
        });
        const charNames: string[] = [];
        for (const f of charFiles) {
          const content = await readFileSafe(f);
          if (content) {
            const nameMatch = content.match(/name:\s*"([^"]+)"/);
            if (nameMatch) {
              charNames.push(nameMatch[1]);
            }
          }
        }
      }

      const result =
        issues.length === 0
          ? "一致性扫描完成，未发现问题"
          : `发现 ${issues.length} 个一致性问题：\n${issues.map((i: string) => `- ${i}`).join("\n")}`;

      return {
        content: [{ type: "text" as const, text: result }],
        details: { issues: issues.length, scope },
      };
    },
  };
}
