import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { writeFile } from "../utils/file.js";

export function createProjectWriterTool(projectDir: string): AgentTool {
  return {
    name: "write_project_file",
    label: "Write Project File",
    description:
      "将内容写入项目文件。自动创建不存在的目录。路径相对于项目根目录。",
    parameters: Type.Object({
      file_path: Type.String({
        description: "相对于项目根目录的文件路径",
      }),
      content: Type.String({
        description: "要写入的文件内容",
      }),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const fullPath = path.join(projectDir, params.file_path);
      await writeFile(fullPath, params.content);
      return {
        content: [
          {
            type: "text" as const,
            text: `已写入: ${params.file_path} (${params.content.length} 字符)`,
          },
        ],
        details: { path: params.file_path, written: true },
      };
    },
  };
}
