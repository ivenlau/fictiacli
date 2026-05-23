import type { Command } from "commander";
import { StateTracker } from "../../core/state-tracker.js";
import { displayProgress } from "../prompts/progress.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";

export function registerStatusCommand(program: Command): void {
  program
    .command("status")
    .description("查看项目进度和各阶段状态")
    .action(async () => {
      try {
        const projectDir = await resolveProjectDir();
        const tracker = new StateTracker(projectDir);
        await tracker.load();
        const chapterProgress = await tracker.getChapterProgress();
        displayProgress(tracker, chapterProgress);
      } catch (error) {
        log.error(`获取状态失败: ${error}`);
        process.exit(1);
      }
    });
}
