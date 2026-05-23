import type { Command } from "commander";
import chalk from "chalk";
import inquirer from "inquirer";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import { showStageMenu, showChapterMenu } from "./start.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerResumeCommand(program: Command): void {
  program
    .command("resume")
    .description("继续上次的工作")
    .action(async () => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        console.log(chalk.bold("恢复上次工作状态..."));
        console.log();

        // Handle failed stage first
        const failedStage = orchestrator.getStateTracker().getFailedStage() as StageName | null;
        if (failedStage) {
          const failedState = orchestrator.getStateTracker().getState(failedStage);
          log.warn(`阶段 "${STAGE_LABELS[failedStage]}" 上次运行失败: ${failedState.reason ?? "未知错误"}`);
          const { retry } = await inquirer.prompt([
            {
              type: "list",
              name: "retry",
              message: "是否重试?",
              choices: [
                { name: "↺ 重试该阶段", value: "retry" },
                { name: "→ 退出", value: "exit" },
              ],
            },
          ]);
          if (retry === "retry") {
            await orchestrator.resetStage(failedStage);
          } else {
            return;
          }
        }

        // Find current stage
        const currentStage = (orchestrator.getStateTracker().getInProgressStage()
          ?? orchestrator.getStateTracker().getNextPendingStage()) as StageName | null;

        if (!currentStage) {
          log.success("所有阶段已完成!");
          return;
        }

        // Jump directly to the appropriate menu
        if (currentStage === "chapters") {
          await showChapterMenu(orchestrator);
        } else {
          await showStageMenu(orchestrator, currentStage);
        }
      } catch (error) {
        log.error(`恢复失败: ${error}`);
        process.exit(1);
      }
    });
}
