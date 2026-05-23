import type { Command } from "commander";
import * as path from "path";
import chalk from "chalk";
import { SeriesManager } from "../../core/series-manager.js";
import { log } from "../../utils/logger.js";
import { readFileSafe } from "../../utils/file.js";
import { parseYaml } from "../../utils/yaml.js";
import type { SeriesConfig } from "../../core/series-manager.js";

export function registerSeriesCommand(program: Command): void {
  const seriesCmd = program
    .command("series")
    .description("系列小说管理");

  seriesCmd
    .command("new <name>")
    .description("创建新系列")
    .action(async (name: string) => {
      try {
        const seriesDir = process.cwd();
        const manager = new SeriesManager(seriesDir);
        await manager.createSeries(name);

        log.success(`系列 "${name}" 创建成功!`);
        console.log();
        console.log(chalk.dim("下一步:"));
        console.log(chalk.dim(`  fictia series add-book "第一卷"`));
        console.log();
      } catch (error) {
        log.error(`创建系列失败: ${error}`);
        process.exit(1);
      }
    });

  seriesCmd
    .command("add-book <name>")
    .description("在系列中添加新书")
    .action(async (name: string) => {
      try {
        const seriesDir = process.cwd();
        const manager = new SeriesManager(seriesDir);
        const bookDir = await manager.addBook(name);

        log.success(`已添加新书: ${name}`);
        log.info(`书籍目录: ${bookDir}`);
        console.log();
        console.log(chalk.dim("下一步:"));
        console.log(chalk.dim(`  cd ${bookDir}`));
        console.log(chalk.dim(`  fictia start`));
        console.log();
      } catch (error) {
        log.error(`添加书籍失败: ${error}`);
        process.exit(1);
      }
    });

  seriesCmd
    .command("list")
    .description("列出系列中的所有书籍")
    .action(async () => {
      try {
        const seriesDir = process.cwd();
        const content = await readFileSafe(
          path.join(seriesDir, "series.yaml")
        );

        if (!content) {
          log.error("未找到系列配置。请在系列目录中运行此命令。");
          process.exit(1);
        }

        const config = parseYaml<SeriesConfig>(content);

        console.log();
        console.log(chalk.bold(`系列: ${config.name}`));
        console.log(chalk.dim(`创建时间: ${config.created}`));
        console.log();

        if (config.books.length === 0) {
          log.info("暂无书籍。使用 `fictia series add-book <name>` 添加。");
          return;
        }

        const STATUS_ICONS: Record<string, string> = {
          not_started: chalk.dim("○"),
          in_progress: chalk.yellow("◐"),
          completed: chalk.green("●"),
        };

        for (const book of config.books) {
          const icon = STATUS_ICONS[book.status] ?? "?";
          console.log(`  ${icon} ${book.id} - ${book.name}`);
        }
        console.log();
      } catch (error) {
        log.error(`列出书籍失败: ${error}`);
        process.exit(1);
      }
    });

  seriesCmd
    .command("edit <target>")
    .description("编辑系列共享资源 (world/characters)")
    .action(async (target: string) => {
      try {
        const seriesDir = process.cwd();
        const validTargets = ["world", "characters"];

        if (!validTargets.includes(target)) {
          log.error(`无效目标: ${target}。可选: ${validTargets.join(", ")}`);
          process.exit(1);
        }

        log.info(`编辑系列共享资源: ${target}`);
        log.info(`请直接编辑 ${seriesDir}/${target}/ 目录下的文件`);
        log.info("修改将自动影响系列中的所有书籍");
      } catch (error) {
        log.error(`操作失败: ${error}`);
        process.exit(1);
      }
    });
}
