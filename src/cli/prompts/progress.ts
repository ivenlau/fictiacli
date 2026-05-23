import chalk from "chalk";
import type { StateTracker } from "../../core/state-tracker.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import type { StageName } from "../../agents/base-agent.js";

const STATUS_ICONS: Record<string, string> = {
  not_started: chalk.dim("○"),
  in_progress: chalk.yellow("◐"),
  pending_confirm: chalk.cyan("◑"),
  confirmed: chalk.green("●"),
  needs_update: chalk.magenta("◑"),
  failed: chalk.red("✖"),
};

const STATUS_LABELS: Record<string, string> = {
  not_started: chalk.dim("未开始"),
  in_progress: chalk.yellow("进行中"),
  pending_confirm: chalk.cyan("待确认"),
  confirmed: chalk.green("已完成"),
  needs_update: chalk.magenta("需更新"),
  failed: chalk.red("失败"),
};

/**
 * Display the full pipeline progress table.
 */
export function displayProgress(stateTracker: StateTracker, chapterProgress?: { written: number; total: number }): void {
  const states = stateTracker.getAllStates();
  const progress = stateTracker.getProgress();

  console.log();
  console.log(chalk.bold.underline("项目进度"));
  console.log();

  const stages: StageName[] = [
    "genre_analysis",
    "architecture",
    "style",
    "art_design",
    "narrative_weave",
    "world",
    "characters",
    "story",
    "chapters",
    "editor",
    "consistency",
  ];

  for (const stage of stages) {
    const state = states[stage] ?? { status: "not_started" };
    const icon = STATUS_ICONS[state.status] ?? "?";
    const label = STATUS_LABELS[state.status] ?? state.status;
    const stageLabel = STAGE_LABELS[stage];

    let line = `  ${icon} ${stageLabel.padEnd(10)} ${label}`;

    // Show chapter progress for the chapters stage
    if (stage === "chapters" && chapterProgress && chapterProgress.total > 0) {
      const chPct = Math.round((chapterProgress.written / chapterProgress.total) * 100);
      line += chalk.cyan(` (${chapterProgress.written}/${chapterProgress.total} 章, ${chPct}%)`);
    }

    if (state.reason) {
      line += chalk.dim(` (${state.reason})`);
    }
    console.log(line);
  }

  console.log();
  const bar = renderProgressBar(progress.percentage, 30);
  console.log(
    `  进度: ${bar} ${progress.confirmed}/${progress.total} (${progress.percentage}%)`
  );
  console.log();
}

/**
 * Render a text progress bar.
 */
function renderProgressBar(percentage: number, width: number): string {
  const filled = Math.round((percentage / 100) * width);
  const empty = width - filled;
  return chalk.green("█".repeat(filled)) + chalk.dim("░".repeat(empty));
}
