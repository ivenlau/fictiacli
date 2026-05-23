import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { readFileSafe } from "../utils/file.js";

export function createProjectReaderTool(projectDir: string): AgentTool {
  return {
    name: "read_project_file",
    label: "Read Project File",
    description:
      "读取项目中的文件。支持 .md, .yaml, .json 格式。返回文件内容。路径相对于项目根目录。",
    parameters: Type.Object({
      file_path: Type.String({
        description:
          "相对于项目根目录的文件路径，如 'style-guide.md', 'characters/protagonist.md'",
      }),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const fullPath = path.join(projectDir, params.file_path);
      const content = await readFileSafe(fullPath);
      if (content === null) {
        return {
          content: [{ type: "text" as const, text: `文件不存在: ${params.file_path}` }],
          details: { error: true },
          isError: true,
        };
      }
      return {
        content: [{ type: "text" as const, text: content }],
        details: { path: params.file_path, size: content.length },
      };
    },
  };
}
