import type { Command } from "commander";
import { StateTracker } from "../../core/state-tracker.js";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerConfirmCommand(program: Command): void {
  program
    .command("confirm [stage]")
    .description("确认当前阶段产出 (不指定则确认所有待确认阶段)")
    .action(async (stage?: string) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        if (stage) {
          const stageName = stage as StageName;
          if (!STAGE_LABELS[stageName]) {
            log.error(`未知阶段: ${stage}`);
            process.exit(1);
          }
          const hasMore = await orchestrator.confirmStage(stageName);
          if (hasMore) {
            log.info(`阶段 "${STAGE_LABELS[stageName]}" 已确认，仍有剩余工作。可使用 \`fictia start\` 继续。`);
          }
        } else {
          // Confirm all pending_confirm stages
          const tracker = orchestrator.getStateTracker();
          const states = tracker.getAllStates();
          let confirmed = 0;
          let hasRemaining = 0;

          for (const [name, state] of Object.entries(states)) {
            if (state.status === "pending_confirm" || state.status === "in_progress") {
              const hasMore = await orchestrator.confirmStage(name as StageName);
              if (hasMore) {
                hasRemaining++;
              } else {
                confirmed++;
              }
            }
          }

          if (confirmed === 0 && hasRemaining === 0) {
            log.info("没有待确认的阶段");
          } else {
            if (confirmed > 0) {
              log.success(`${confirmed} 个阶段已确认`);
            }
            if (hasRemaining > 0) {
              log.info(`${hasRemaining} 个阶段已确认，仍有剩余工作。可使用 \`fictia start\` 继续。`);
            }
          }
        }
      } catch (error) {
        log.error(`确认失败: ${error}`);
        process.exit(1);
      }
    });
}
