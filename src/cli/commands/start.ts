import type { Command } from "commander";
import chalk from "chalk";
import inquirer from "inquirer";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS, PIPELINE_DEFINITIONS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { displayProgress } from "../prompts/progress.js";
import { promptConfirmStage } from "../prompts/confirm.js";
import { promptMultilineInput } from "../prompts/multiline-input.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import { readFileSafe, listFiles } from "../../utils/file.js";
import * as path from "path";
import type { AgentRunResult, StageName } from "../../agents/base-agent.js";

const STATUS_ICONS: Record<string, string> = {
  not_started: chalk.dim("○"),
  in_progress: chalk.yellow("◐"),
  pending_confirm: chalk.cyan("◑"),
  confirmed: chalk.green("●"),
  needs_update: chalk.magenta("◑"),
  failed: chalk.red("✖"),
};

async function showProgress(orchestrator: Orchestrator): Promise<void> {
  const tracker = orchestrator.getStateTracker();
  const chapterProgress = await tracker.getChapterProgress();
  displayProgress(tracker, chapterProgress);
}

// ─── Main Menu ─────────────────────────────────────────────

const MAIN_MENU_STAGES: StageName[] = [
  "genre_analysis",
  "architecture",
  "style",
  "art_design",
  "narrative_weave",
  "world",
  "characters",
  "story",
  "chapters",
  "consistency",
];

async function showMainMenu(orchestrator: Orchestrator): Promise<void> {
  while (true) {
    const tracker = orchestrator.getStateTracker();
    await tracker.getChapterProgress();
    const chapterProgress = { ...(await tracker.getChapterProgress()) };
    const states = tracker.getAllStates();
    const progress = tracker.getProgress();

    console.log();
    console.log(chalk.bold.underline("创作流水线"));
    console.log();

    const confirmedSet = new Set(
      Object.entries(states).filter(([, s]) => s.status === "confirmed").map(([n]) => n)
    );

    // Build selectable choices (only stages with deps met)
    const choices: { name: string; value: string }[] = [];
    for (const stage of MAIN_MENU_STAGES) {
      const def = PIPELINE_DEFINITIONS.find(d => d.name === stage);
      const locked = def?.dependsOn.some(d => !confirmedSet.has(d)) ?? false;
      if (locked) continue;

      const state = states[stage] ?? { status: "not_started" };
      const icon = STATUS_ICONS[state.status] ?? "?";
      const label = STAGE_LABELS[stage];

      let display = `  ${icon} ${label.padEnd(10)}`;
      if (stage === "chapters" && chapterProgress.total > 0) {
        const chPct = Math.round((chapterProgress.written / chapterProgress.total) * 100);
        display += chalk.cyan(` (${chapterProgress.written}/${chapterProgress.total} 章, ${chPct}%)`);
      }
      if (state.reason) {
        display += chalk.dim(` (${state.reason})`);
      }
      choices.push({ name: display, value: stage });
    }

    choices.push(new inquirer.Separator() as any);
    choices.push({ name: "→ 退出", value: "exit" });

    const bar = renderProgressBar(progress.percentage, 30);
    console.log(`  进度: ${bar} ${progress.confirmed}/${progress.total} (${progress.percentage}%)`);
    console.log();

    if (choices.length <= 2) {
      // Only separator + exit — no selectable stages
      log.info("没有可操作的阶段");
      return;
    }

    const { stage } = await inquirer.prompt([
      {
        type: "list",
        name: "stage",
        message: "选择阶段:",
        choices,
        pageSize: 20,
      },
    ]);

    if (stage === "exit") return;

    if (stage === "chapters") {
      await showChapterMenu(orchestrator);
    } else {
      await showStageMenu(orchestrator, stage as StageName);
    }
  }
}

// ─── Stage Operations Menu ─────────────────────────────────

export async function showStageMenu(orchestrator: Orchestrator, stageName: StageName): Promise<void> {
  while (true) {
    const state = orchestrator.getStateTracker().getState(stageName);
    const icon = STATUS_ICONS[state.status] ?? "?";
    const hasOutput = await orchestrator.getStageOutput(stageName);

    console.log();
    console.log(chalk.bold(`操作: ${icon} ${STAGE_LABELS[stageName]}`));
    console.log(chalk.dim("─".repeat(40)));

    const choices = [];
    if (hasOutput) {
      choices.push({ name: "✔ 确认", value: "confirm" });
    }
    choices.push({ name: hasOutput ? "↺ 重写" : "▶ 开始", value: "run" });
    choices.push({ name: "✎ 编辑修改", value: "edit" });
    choices.push(new inquirer.Separator() as any);
    choices.push({ name: "← 返回", value: "back" });

    const { action } = await inquirer.prompt([
      { type: "list", name: "action", message: "选择操作:", choices },
    ]);

    switch (action) {
      case "back":
        return;
      case "confirm":
        await orchestrator.confirmStage(stageName);
        return;
      case "run": {
        const result = await runStageSafe(orchestrator, stageName, { redo: true });
        if (!result) break;
        const confirmed = await showPostRunMenu(orchestrator, stageName, async (directive) => {
          return runStageSafe(orchestrator, stageName, { directive });
        });
        if (confirmed) return;
        break;
      }
      case "edit": {
        const directive = await promptMultilineInput("请输入修改指导意见");
        if (!directive) break;
        const result = await runStageSafe(orchestrator, stageName, { directive });
        if (!result) break;
        const confirmed = await showPostRunMenu(orchestrator, stageName, async (dir) => {
          return runStageSafe(orchestrator, stageName, { directive: dir });
        });
        if (confirmed) return;
        break;
      }
    }
  }
}

/**
 * Post-run confirmation menu. Calls confirmStage on confirm, returns true.
 */
async function showPostRunMenu(
  orchestrator: Orchestrator,
  stageName: StageName,
  rerun: (directive?: string) => Promise<AgentRunResult | null>
): Promise<boolean> {
  while (true) {
    console.log();
    console.log(chalk.bold(`结果: ${STAGE_LABELS[stageName]}`));
    console.log(chalk.dim("─".repeat(40)));

    const { action } = await inquirer.prompt([
      {
        type: "list",
        name: "action",
        message: "选择操作:",
        choices: [
          { name: "✔ 确认", value: "confirm" },
          { name: "↺ 重写", value: "redo" },
          { name: "✎ 编辑修改", value: "edit" },
          new inquirer.Separator() as any,
          { name: "← 返回", value: "back" },
        ],
      },
    ]);

    switch (action) {
      case "confirm":
        await orchestrator.confirmStage(stageName);
        return true;
      case "redo": {
        const redoResult = await rerun();
        if (redoResult) continue;
        continue;
      }
      case "edit": {
        const directive = await promptMultilineInput("请输入修改指导意见");
        if (!directive) continue;
        const editResult = await rerun(directive);
        if (editResult) continue;
        continue;
      }
      case "back":
        return false;
    }
  }
}

// ─── Chapter List Menu ─────────────────────────────────────

interface ChapterInfo {
  number: number;
  label: string;
  chPath: string;
  written: boolean;
}

async function buildChapterList(projectDir: string): Promise<ChapterInfo[]> {
  const outlineDir = path.join(projectDir, "outline", "chapters");
  const outlineFiles = await listFiles(outlineDir, { extensions: [".md"] });
  const sorted = outlineFiles.sort();

  // Build map of written chapter files: basename -> relative path
  const writtenMap = new Map<string, string>();
  try {
    const chapterFiles = await listFiles(path.join(projectDir, "chapters"), {
      recursive: true,
      extensions: [".md"],
    });
    for (const f of chapterFiles) {
      const rel = path.relative(projectDir, f).replace(/\\/g, "/");
      writtenMap.set(path.basename(f), rel);
    }
  } catch {
    // chapters/ doesn't exist
  }

  const chapters: ChapterInfo[] = [];
  for (const file of sorted) {
    const basename = path.basename(file, ".md");
    const match = basename.match(/^ch(\d+)$/);
    if (!match) continue;
    const num = Number(match[1]);
    const numStr = String(num).padStart(2, "0");

    // Read first line for chapter title
    const content = await readFileSafe(file);
    let title = "";
    if (content) {
      const firstLine = content.split("\n").find(l => l.trim());
      if (firstLine) {
        title = firstLine.replace(/^#+\s*/, "").trim();
      }
    }

    const chFileName = `ch${numStr}.md`;
    const writtenPath = writtenMap.get(chFileName);
    chapters.push({
      number: num,
      label: `${chFileName}${title ? ` ${title}` : ""}`,
      chPath: writtenPath ?? `chapters/ch${numStr}.md`,
      written: !!writtenPath,
    });
  }

  return chapters;
}

export async function showChapterMenu(orchestrator: Orchestrator): Promise<void> {
  const chapters = await buildChapterList(orchestrator.getProjectDir());

  console.log();
  console.log(chalk.bold("章节列表"));
  console.log(chalk.dim("─".repeat(40)));

  const choices: { name: string; value: string }[] = [];
  for (const ch of chapters) {
    const icon = ch.written ? chalk.green("●") : chalk.dim("○");
    choices.push({ name: `  ${icon} ${ch.label}`, value: ch.chPath });
  }
  choices.push(new inquirer.Separator() as any);
  choices.push({ name: "← 返回主菜单", value: "back" });

  const { chapter } = await inquirer.prompt([
    {
      type: "list",
      name: "chapter",
      message: "选择章节:",
      choices,
      pageSize: 25,
    },
  ]);

  if (chapter === "back") return;

  const ch = chapters.find(c => c.chPath === chapter);
  await showChapterOps(orchestrator, chapter, ch?.written ?? false);
}

// ─── Chapter Operations Menu ───────────────────────────────

async function showChapterOps(orchestrator: Orchestrator, chapterPath: string, written: boolean): Promise<void> {
  while (true) {
    console.log();
    console.log(chalk.bold(`操作: ${chapterPath}`));
    console.log(chalk.dim("─".repeat(40)));

    const choices = [];
    if (written) {
      choices.push({ name: "✔ 确认已写", value: "confirm" });
    }
    choices.push({ name: written ? "↺ 重写" : "▶ 开始写作", value: "run" });
    choices.push({ name: "✎ 编辑修改", value: "edit" });
    if (written) {
      choices.push({ name: "审查 编辑审核", value: "review" });
    }
    choices.push(new inquirer.Separator() as any);
    choices.push({ name: "← 返回章节列表", value: "back" });

    const { action } = await inquirer.prompt([
      { type: "list", name: "action", message: "选择操作:", choices },
    ]);

    switch (action) {
      case "back":
        return;
      case "confirm": {
        const hasMore = await orchestrator.confirmStage("chapters");
        if (hasMore) {
          log.info("章节已确认，继续下一章");
        } else {
          log.success("所有章节已完成!");
        }
        return;
      }
      case "run": {
        const result = await runStageSafe(orchestrator, "chapters", { redo: true, incrementalTarget: chapterPath });
        if (!result) break;
        const confirmed = await showChapterPostRunMenu(orchestrator, chapterPath, async (directive) => {
          return runStageSafe(orchestrator, "chapters", { directive, incrementalTarget: chapterPath });
        });
        if (confirmed) return;
        break;
      }
      case "edit": {
        const directive = await promptMultilineInput("请输入修改指导意见");
        if (!directive) break;
        const result = await runStageSafe(orchestrator, "chapters", { directive, incrementalTarget: chapterPath });
        if (!result) break;
        const confirmed = await showChapterPostRunMenu(orchestrator, chapterPath, async (dir) => {
          return runStageSafe(orchestrator, "chapters", { directive: dir, incrementalTarget: chapterPath });
        });
        if (confirmed) return;
        break;
      }
      case "review": {
        const result = await runStageSafe(orchestrator, "editor", {
          incrementalTarget: `chapters/act-1/${chapterPath}`,
        });
        if (result) {
          console.log();
          log.divider();
          console.log(chalk.bold(`审核报告: ${chapterPath}`));
          log.divider();
          console.log(result.output);
          console.log();
          await inquirer.prompt([
            { type: "list", name: "ok", message: "", choices: [{ name: "返回", value: "ok" }] },
          ]);
        }
        break;
      }
    }
  }
}

/**
 * Post-run confirmation menu for chapters. Calls confirmStage on confirm.
 */
async function showChapterPostRunMenu(
  orchestrator: Orchestrator,
  chapterPath: string,
  rerun: (directive?: string) => Promise<AgentRunResult | null>
): Promise<boolean> {
  while (true) {
    console.log();
    console.log(chalk.bold(`结果: ${chapterPath}`));
    console.log(chalk.dim("─".repeat(40)));

    const { action } = await inquirer.prompt([
      {
        type: "list",
        name: "action",
        message: "选择操作:",
        choices: [
          { name: "✔ 确认已写", value: "confirm" },
          { name: "↺ 重写", value: "redo" },
          { name: "✎ 编辑修改", value: "edit" },
          new inquirer.Separator() as any,
          { name: "← 返回", value: "back" },
        ],
      },
    ]);

    switch (action) {
      case "confirm": {
        const hasMore = await orchestrator.confirmStage("chapters");
        if (hasMore) {
          log.info("章节已确认，继续下一章");
        } else {
          log.success("所有章节已完成!");
        }
        return true;
      }
      case "redo": {
        await rerun();
        continue;
      }
      case "edit": {
        const directive = await promptMultilineInput("请输入修改指导意见");
        if (!directive) continue;
        await rerun(directive);
        continue;
      }
      case "back":
        return false;
    }
  }
}

// ─── Helpers ───────────────────────────────────────────────

function renderProgressBar(percentage: number, width: number): string {
  const filled = Math.round((percentage / 100) * width);
  const empty = width - filled;
  return chalk.green("█".repeat(filled)) + chalk.dim("░".repeat(empty));
}

async function runStageSafe(
  orchestrator: Orchestrator,
  stageName: StageName,
  options?: { redo?: boolean; directive?: string; incrementalTarget?: string }
): Promise<AgentRunResult | null> {
  try {
    return await orchestrator.runStage(stageName, options);
  } catch (error) {
    log.error(`阶段运行失败: ${error}`);
    return null;
  }
}

// ─── Commands ──────────────────────────────────────────────

export function registerStartCommand(program: Command): void {
  program
    .command("start")
    .description("打开创作流水线菜单")
    .action(async () => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();
        await showMainMenu(orchestrator);
      } catch (error) {
        log.error(`启动失败: ${error}`);
        process.exit(1);
      }
    });
}

/**
 * Run the pipeline interactively, prompting user at each stage.
 * Used by edit.ts and other commands that need auto-pipeline mode.
 */
export async function runPipelineInteractive(
  orchestrator: Orchestrator
): Promise<void> {
  while (true) {
    // Check for failed stage first — show error reason and prompt retry
    const failedStage = orchestrator.getStateTracker().getFailedStage() as StageName | null;
    if (failedStage) {
      const failedState = orchestrator.getStateTracker().getState(failedStage);
      log.warn(`阶段 "${failedStage}" 上次运行失败: ${failedState.reason ?? "未知错误"}`);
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
        continue;
      }
      return;
    }

    // Check for in_progress stage first (e.g. user previously skipped confirmation)
    let currentStage = orchestrator.getStateTracker().getInProgressStage()
      ?? orchestrator.getStateTracker().getNextPendingStage();
    if (!currentStage) {
      log.success("所有阶段已完成!");
      await showProgress(orchestrator);
      return;
    }

    let result: AgentRunResult;
    const stageState = orchestrator.getStateTracker().getState(currentStage);

    if (stageState.status === "in_progress") {
      // Stage was started but not confirmed (e.g. user skipped) — check for existing output
      const existingOutput = await orchestrator.getStageOutput(currentStage as any);
      if (existingOutput) {
        result = existingOutput;
      } else {
        // No output files — re-run the stage
        try {
          result = await orchestrator.runStage(currentStage as any, { redo: true });
        } catch (error) {
          log.error(`阶段运行失败: ${error}`);
          const { retry } = await inquirer.prompt([
            {
              type: "list",
              name: "retry",
              message: "阶段运行失败，请选择操作:",
              choices: [
                { name: "↺ 重试当前阶段", value: "retry" },
                { name: "→ 退出", value: "exit" },
              ],
            },
          ]);
          if (retry === "retry") {
            await orchestrator.resetStage(currentStage as StageName);
            continue;
          }
          return;
        }
      }
    } else {
      // Normal pending stage — run via orchestrator
      try {
        const r = await orchestrator.start();
        if (!r) {
          log.success("所有阶段已完成!");
          await showProgress(orchestrator);
          return;
        }
        result = r;
      } catch (error) {
        log.error(`阶段运行失败: ${error}`);
        const { retry } = await inquirer.prompt([
          {
            type: "list",
            name: "retry",
            message: "阶段运行失败，请选择操作:",
            choices: [
              { name: "↺ 重试当前阶段", value: "retry" },
              { name: "→ 退出", value: "exit" },
            ],
          },
        ]);
        if (retry === "retry") {
          await orchestrator.resetStage(currentStage as StageName);
          continue;
        }
        return;
      }
    }

    // Prompt for confirmation on the stage that just ran
    const action = await promptConfirmStage(currentStage as any, result);

    switch (action.action) {
      case "confirm":
        await orchestrator.confirmStage(currentStage as any);
        break;
      case "redo": {
        const redoResult = await orchestrator.runStage(currentStage as any, { redo: true });
        const redoAction = await promptConfirmStage(currentStage as any, redoResult);
        if (redoAction.action === "confirm") {
          await orchestrator.confirmStage(currentStage as any);
        }
        break;
      }
      case "edit": {
        await orchestrator.onStageModified(currentStage as any, action.directive!);
        const editResult = await orchestrator.runStage(currentStage as any, {
          directive: action.directive,
        });
        const editAction = await promptConfirmStage(currentStage as any, editResult);
        if (editAction.action === "confirm") {
          await orchestrator.confirmStage(currentStage as any);
        }
        break;
      }
      case "skip":
        log.info("已跳过，可稍后使用 `fictia resume` 继续");
        return;
    }
  }
}
