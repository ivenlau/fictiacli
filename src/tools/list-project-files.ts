import { Type } from "@sinclair/typebox";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import * as path from "path";
import { listFiles, relativePath } from "../utils/file.js";

export function createListProjectFilesTool(projectDir: string): AgentTool {
  return {
    name: "list_project_files",
    label: "List Project Files",
    description:
      "列出项目中的文件。可选按目录过滤和按扩展名过滤。返回相对于项目根目录的路径列表。",
    parameters: Type.Object({
      directory: Type.Optional(
        Type.String({
          description: "要列出的子目录，如 'characters', 'chapters'。不填则列出全部。",
        })
      ),
      extension: Type.Optional(
        Type.String({
          description: "文件扩展名过滤，如 '.md', '.yaml'",
        })
      ),
      recursive: Type.Optional(
        Type.Boolean({
          description: "是否递归列出子目录。默认 true。",
        })
      ),
    }),
    execute: async (_toolCallId: string, params: any) => {
      const targetDir = params.directory
        ? path.join(projectDir, params.directory)
        : projectDir;

      const extensions = params.extension ? [params.extension] : undefined;
      const files = await listFiles(targetDir, {
        recursive: params.recursive !== false,
        extensions,
      });

      const relativeFiles = files.map((f) => relativePath(projectDir, f));

      return {
        content: [
          {
            type: "text" as const,
            text:
              relativeFiles.length > 0
                ? relativeFiles.join("\n")
                : "没有找到匹配的文件",
          },
        ],
        details: { count: relativeFiles.length },
      };
    },
  };
}
