import type { Command } from "commander";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { promptConfirmStage } from "../prompts/confirm.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerRedoCommand(program: Command): void {
  program
    .command("redo <stage>")
    .description("重新运行指定阶段")
    .option("-d, --directive <text>", "指导指令")
    .action(async (stage: string, options: { directive?: string }) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        const stageName = stage as StageName;
        if (!STAGE_LABELS[stageName]) {
          log.error(`未知阶段: ${stage}`);
          process.exit(1);
        }

        log.info(`重新运行阶段: ${STAGE_LABELS[stageName]}`);

        const result = await orchestrator.runStage(stageName, {
          redo: true,
          directive: options.directive,
        });

        const action = await promptConfirmStage(stageName, result);
        if (action.action === "confirm") {
          const hasMore = await orchestrator.confirmStage(stageName);
          if (hasMore) {
            log.info(`阶段 "${STAGE_LABELS[stageName]}" 已确认，仍有剩余工作。可使用 \`fictia start\` 继续。`);
          }
        }
      } catch (error) {
        log.error(`重做失败: ${error}`);
        process.exit(1);
      }
    });
}
