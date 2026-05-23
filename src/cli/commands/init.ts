import type { Command } from "commander";
import * as path from "path";
import chalk from "chalk";
import { log } from "../../utils/logger.js";
import { fileExists, writeFile, ensureDir } from "../../utils/file.js";
import { dumpYaml } from "../../utils/yaml.js";
import { DEFAULTS } from "../../config/defaults.js";
import type { Project } from "../../schemas/project.js";

export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("在已有目录初始化 Fictia 项目")
    .option("-n, --name <name>", "项目名称 (默认使用目录名)")
    .action(async (options: { name?: string }) => {
      try {
        const projectDir = process.cwd();

        if (await fileExists(path.join(projectDir, "project.yaml"))) {
          log.error("当前目录已是 Fictia 项目");
          process.exit(1);
        }

        const name = options.name ?? path.basename(projectDir);

        // Create directory structure
        const dirs = [
          "characters/supporting",
          "outline/chapters",
          "chapters/act-1",
          "chapters/act-2",
          "chapters/act-3",
          "reviews",
          "world",
        ];

        for (const dir of dirs) {
          await ensureDir(path.join(projectDir, dir));
        }

        const project: Project = {
          name,
          created: new Date().toISOString(),
          last_modified: new Date().toISOString(),
          version: 1,
          target_words: DEFAULTS.target_words,
          chapter_target_words: DEFAULTS.chapter_target_words,
          pipeline: {},
          chapters: { total: 0, written: 0, confirmed: 0 },
        };

        await writeFile(
          path.join(projectDir, "project.yaml"),
          dumpYaml(project)
        );

        log.success(`Fictia 项目 "${name}" 初始化成功!`);
        console.log();
        console.log(chalk.dim("下一步:"));
        console.log(chalk.dim("  fictia start"));
        console.log();
      } catch (error) {
        log.error(`初始化失败: ${error}`);
        process.exit(1);
      }
    });
}
