import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import * as fs from "fs/promises";
import { readFileSafe } from "../utils/file.js";
import { ensureDir, writeFile } from "../utils/file.js";

export function createEditProjectFileTool(projectDir: string): AgentTool {
  return {
    name: "edit_project_file",
    label: "Edit Project File",
    description:
      "对项目文件进行局部修改（精确文本替换）。适用于修改少量内容、调整措辞、补充段落等场景。" +
      "如果需要大幅重写或调整整体结构，请使用 write_project_file。" +
      "路径相对于项目根目录。",
    parameters: Type.Object({
      file_path: Type.String({
        description: "相对于项目根目录的文件路径",
      }),
      old_text: Type.String({
        description: "要替换的原文（必须与文件中的内容完全匹配，包括换行和缩进）",
      }),
      new_text: Type.String({
        description: "替换后的内容",
      }),
      replace_all: Type.Optional(
        Type.Boolean({
          description: "是否替换所有匹配项（默认 false，仅替换第一处）",
          default: false,
        })
      ),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const fullPath = path.join(projectDir, params.file_path);
      const content = await readFileSafe(fullPath);

      if (content === null) {
        return {
          content: [
            {
              type: "text" as const,
              text: `错误: 文件不存在 ${params.file_path}，无法编辑。请先使用 write_project_file 创建文件。`,
            },
          ],
          details: { error: true },
          isError: true,
        };
      }

      const { old_text, new_text, replace_all } = params;

      // Check if old_text exists in the file
      if (!content.includes(old_text)) {
        // Try to help the agent find the right text
        const snippet = old_text.slice(0, 60);
        return {
          content: [
            {
              type: "text" as const,
              text:
                `错误: 在 ${params.file_path} 中未找到匹配的文本。\n` +
                `查找内容: "${snippet}${old_text.length > 60 ? "..." : ""}"\n\n` +
                `请先使用 read_project_file 读取文件内容，确认要替换的文本后再编辑。`,
            },
          ],
          details: { error: true },
          isError: true,
        };
      }

      // Count occurrences
      const count = content.split(old_text).length - 1;
      if (!replace_all && count > 1) {
        return {
          content: [
            {
              type: "text" as const,
              text:
                `警告: 找到 ${count} 处匹配。默认只替换第一处。\n` +
                `如需替换所有匹配，请设置 replace_all=true。\n` +
                `如需精确替换某一处，请提供更多上下文使 old_text 唯一。`,
            },
          ],
          details: { count, replaced: false },
        };
      }

      // Perform replacement
      let newContent: string;
      if (replace_all) {
        newContent = content.split(old_text).join(new_text);
      } else {
        newContent = content.replace(old_text, new_text);
      }

      await writeFile(fullPath, newContent);

      const replacedCount = replace_all ? count : 1;
      return {
        content: [
          {
            type: "text" as const,
            text: `已编辑: ${params.file_path} (${replacedCount} 处替换)`,
          },
        ],
        details: { path: params.file_path, edited: true, replacedCount },
      };
    },
  };
}
