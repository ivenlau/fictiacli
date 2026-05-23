import type { Command } from "commander";
import * as path from "path";
import chalk from "chalk";
import { promptNewProject } from "../prompts/new-project.js";
import { log } from "../../utils/logger.js";
import { fileExists, writeFile, ensureDir } from "../../utils/file.js";
import { dumpYaml } from "../../utils/yaml.js";
import { DEFAULTS } from "../../config/defaults.js";
import type { Project } from "../../schemas/project.js";

export function registerNewCommand(program: Command): void {
  program
    .command("new [name]")
    .description("创建新的 Fictia 项目")
    .action(async (name?: string) => {
      try {
        const answers = name
          ? { name, genre: "", targetWords: 300000, targetVolumes: 1, author: "", description: "" }
          : await promptNewProject();

        const projectDir = path.resolve(process.cwd(), answers.name);

        if (await fileExists(projectDir)) {
          log.error(`目录 "${answers.name}" 已存在`);
          process.exit(1);
        }

        await createProjectSkeleton(projectDir, answers);
        log.success(`项目 "${answers.name}" 创建成功!`);
        console.log();
        console.log(chalk.dim(`  cd ${answers.name}`));
        console.log(chalk.dim(`  fictia start`));
        console.log();
      } catch (error) {
        log.error(`创建项目失败: ${error}`);
        process.exit(1);
      }
    });
}

interface ProjectAnswers {
  name: string;
  author: string;
  description: string;
  genre: string;
  targetWords: number;
  targetVolumes: number;
}

async function createProjectSkeleton(
  projectDir: string,
  answers: ProjectAnswers
): Promise<void> {
  // Create directory structure
  const dirs = [
    "characters/supporting",
    "outline/chapters",
    "chapters/act-1",
    "chapters/act-2",
    "chapters/act-3",
    "reviews",
    "world",
    "cross-book",
  ];

  for (const dir of dirs) {
    await ensureDir(path.join(projectDir, dir));
  }

  // Create project.yaml
  const project: Project = {
    name: answers.name,
    author: answers.author || undefined,
    description: answers.description || undefined,
    created: new Date().toISOString(),
    last_modified: new Date().toISOString(),
    version: 1,
    genre: answers.genre || undefined,
    target_words: answers.targetWords,
    target_volumes: answers.targetVolumes,
    chapter_target_words: DEFAULTS.chapter_target_words,
    pipeline: {},
    chapters: { total: 0, written: 0, confirmed: 0 },
  };

  await writeFile(
    path.join(projectDir, "project.yaml"),
    dumpYaml(project)
  );

  // Create empty placeholder files
  await writeFile(
    path.join(projectDir, "genre-analysis.md"),
    "# 题材分析\n\n> 等待 Genre Analyst Agent 生成\n"
  );

  await writeFile(
    path.join(projectDir, "blueprint.md"),
    "# 架构蓝图\n\n> 等待 Architect Agent 生成\n"
  );

  await writeFile(
    path.join(projectDir, "style-guide.md"),
    "# 风格指南\n\n> 等待 Style Designer Agent 生成\n"
  );
}
