import type { Command } from "commander";
import chalk from "chalk";
import { Orchestrator } from "../../core/orchestrator.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerReviewCommand(program: Command): void {
  program
    .command("review [chapter]")
    .description("审核指定章节 (如: fictia review ch05)")
    .action(async (chapter?: string) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        const directive = chapter ? `审核章节: ${chapter}` : "审核所有已写章节";

        log.info(`编辑审核: ${directive}`);

        const result = await orchestrator.runStage("editor" as StageName, {
          directive,
        });

        console.log();
        console.log(chalk.bold("审核结果:"));
        console.log(result.output);

        log.info("使用 `fictia write <chapter>` 根据审核意见修改章节");
      } catch (error) {
        log.error(`审核失败: ${error}`);
        process.exit(1);
      }
    });
}
