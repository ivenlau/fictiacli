import type { Command } from "commander";
import chalk from "chalk";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { promptConfirmStage } from "../prompts/confirm.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerRunCommand(program: Command): void {
  program
    .command("run <stage>")
    .description("运行指定阶段 (如: fictia run style)")
    .option("-d, --directive <text>", "指导指令")
    .action(async (stage: string, options: { directive?: string }) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        const stageName = stage as StageName;
        if (!STAGE_LABELS[stageName]) {
          log.error(`未知阶段: ${stage}`);
          console.log(chalk.dim("可用阶段:"));
          for (const [key, label] of Object.entries(STAGE_LABELS)) {
            console.log(chalk.dim(`  ${key} - ${label}`));
          }
          process.exit(1);
        }

        console.log(chalk.bold(`运行阶段: ${STAGE_LABELS[stageName]}`));
        console.log();

        const result = await orchestrator.runStage(stageName, {
          directive: options.directive,
        });

        const action = await promptConfirmStage(stageName, result);
        switch (action.action) {
          case "confirm": {
            const hasMore = await orchestrator.confirmStage(stageName);
            if (hasMore) {
              log.info(`阶段 "${STAGE_LABELS[stageName]}" 已确认，仍有剩余工作。可使用 \`fictia start\` 继续。`);
            }
            break;
          }
          case "redo":
            await orchestrator.runStage(stageName, { redo: true });
            break;
          case "edit":
            await orchestrator.onStageModified(stageName, action.directive!);
            break;
          case "skip":
            log.info("已跳过");
            break;
        }
      } catch (error) {
        log.error(`运行失败: ${error}`);
        process.exit(1);
      }
    });
}
