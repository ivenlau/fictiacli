import type { Command } from "commander";
import chalk from "chalk";
import { Orchestrator } from "../../core/orchestrator.js";
import { log } from "../../utils/logger.js";
import { promptConfirmStage } from "../prompts/confirm.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerWriteCommand(program: Command): void {
  program
    .command("write [target]")
    .description("写章节 (如: fictia write next 或 fictia write ch05)")
    .option("-d, --directive <text>", "写作指导")
    .action(async (target: string = "next", options: { directive?: string }) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        // Verify prerequisite stages are done
        const tracker = orchestrator.getStateTracker();
        const storyState = tracker.getState("story");
        if (storyState.status !== "confirmed") {
          log.error("故事设计阶段尚未完成，请先运行 `fictia run story`");
          process.exit(1);
        }

        log.info(`写作目标: ${target}`);

        const result = await orchestrator.runStage("chapters", {
          directive: `目标: ${target}${options.directive ? `\n指导: ${options.directive}` : ""}`,
        });

        const action = await promptConfirmStage("chapters" as StageName, result);
        if (action.action === "confirm") {
          const hasMore = await orchestrator.confirmStage("chapters" as StageName);
          if (hasMore) {
            log.info("章节已确认，还有更多章节待写。使用 `fictia write next` 继续。");
          } else {
            log.success("所有章节写作完成并已确认");
          }
        }
      } catch (error) {
        log.error(`写作失败: ${error}`);
        process.exit(1);
      }
    });
}
