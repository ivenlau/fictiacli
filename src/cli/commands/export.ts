import type { Command } from "commander";
import * as path from "path";
import chalk from "chalk";
import { resolveProjectDir } from "../utils/project-resolver.js";
import { log } from "../../utils/logger.js";
import { readFileSafe, listFiles, writeFile } from "../../utils/file.js";
import { parseYaml } from "../../utils/yaml.js";
import type { Project } from "../../schemas/project.js";

export function registerExportCommand(program: Command): void {
  program
    .command("export")
    .description("导出完整小说")
    .option("-f, --format <format>", "导出格式 (txt/md)", "md")
    .option("-o, --output <path>", "输出文件路径")
    .action(async (options: { format: string; output?: string }) => {
      try {
        const projectDir = await resolveProjectDir();
        const projectContent = await readFileSafe(
          path.join(projectDir, "project.yaml")
        );
        if (!projectContent) {
          log.error("找不到 project.yaml");
          process.exit(1);
        }

        const project = parseYaml<Project>(projectContent);
        const chapters = await collectChapters(projectDir);

        if (chapters.length === 0) {
          log.warn("没有找到已写章节");
          return;
        }

        const outputName =
          options.output ?? `${project.name}.${options.format}`;
        const outputPath = path.resolve(process.cwd(), outputName);

        if (options.format === "txt") {
          await exportAsTxt(outputPath, project, chapters);
        } else {
          await exportAsMarkdown(outputPath, project, chapters);
        }

        log.success(`已导出到: ${outputPath}`);
        log.info(`共 ${chapters.length} 章`);
      } catch (error) {
        log.error(`导出失败: ${error}`);
        process.exit(1);
      }
    });
}

interface ChapterInfo {
  filename: string;
  title: string;
  content: string;
}

async function collectChapters(projectDir: string): Promise<ChapterInfo[]> {
  const chaptersDir = path.join(projectDir, "chapters");
  const files = await listFiles(chaptersDir, {
    recursive: true,
    extensions: [".md"],
  });

  const chapters: ChapterInfo[] = [];
  for (const file of files.sort()) {
    const content = await readFileSafe(file);
    if (!content) continue;

    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch?.[1] ?? path.basename(file, ".md");

    chapters.push({
      filename: path.relative(projectDir, file),
      title,
      content,
    });
  }

  return chapters;
}

async function exportAsTxt(
  outputPath: string,
  project: Project,
  chapters: ChapterInfo[]
): Promise<void> {
  const lines: string[] = [];
  lines.push(project.name);
  lines.push("=".repeat(project.name.length * 2));
  lines.push("");

  for (const chapter of chapters) {
    lines.push(chapter.title);
    lines.push("-".repeat(40));
    // Strip markdown formatting for plain text
    const plain = chapter.content
      .replace(/^#+\s+/gm, "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1");
    lines.push(plain);
    lines.push("");
    lines.push("");
  }

  await writeFile(outputPath, lines.join("\n"));
}

async function exportAsMarkdown(
  outputPath: string,
  project: Project,
  chapters: ChapterInfo[]
): Promise<void> {
  const lines: string[] = [];
  lines.push(`# ${project.name}`);
  lines.push("");
  if (project.author) {
    lines.push(`> 作者: ${project.author}`);
    lines.push("");
  }
  lines.push("---");
  lines.push("");

  for (const chapter of chapters) {
    lines.push(chapter.content);
    lines.push("");
    lines.push("---");
    lines.push("");
  }

  await writeFile(outputPath, lines.join("\n"));
}
