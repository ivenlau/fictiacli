import type { Command } from "commander";
import chalk from "chalk";
import inquirer from "inquirer";
import { Orchestrator } from "../../core/orchestrator.js";
import { STAGE_LABELS, PIPELINE_DEFINITIONS } from "../../core/pipeline.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import { promptConfirmStage } from "../prompts/confirm.js";
import { promptMultilineInput } from "../prompts/multiline-input.js";
import { runPipelineInteractive } from "./start.js";
import type { StageName } from "../../agents/base-agent.js";

const STATUS_ICONS: Record<string, string> = {
  not_started: chalk.dim("○"),
  in_progress: chalk.yellow("◐"),
  pending_confirm: chalk.cyan("◑"),
  confirmed: chalk.green("●"),
  needs_update: chalk.magenta("◑"),
  failed: chalk.red("✖"),
};

export function registerEditCommand(program: Command): void {
  program
    .command("edit [target]")
    .description("修改指定产出 (如: fictia edit style，或直接 fictia edit 选择)")
    .option("-d, --directive <text>", "修改指令")
    .action(async (target?: string, options?: { directive?: string }) => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        let stageName: StageName | null = null;

        if (target) {
          stageName = resolveTargetToStage(target);
          if (!stageName) {
            log.error(`无法确定 "${target}" 对应的阶段`);
            process.exit(1);
          }
        } else {
          // No target — list stages that have output files
          stageName = await pickStage(orchestrator);
          if (!stageName) return;
        }

        let directive = options?.directive;
        if (!directive) {
          directive = await promptMultilineInput(`请输入对 "${STAGE_LABELS[stageName]}" 的修改意见`) ?? undefined;
          if (!directive) {
            log.info("已取消");
            return;
          }
        }

        log.info(`修改 ${STAGE_LABELS[stageName]}...`);

        const affected = await orchestrator.onStageModified(stageName, directive!);
        if (affected.length > 0) {
          log.warn(
            `以下阶段需要更新: ${affected.map(s => STAGE_LABELS[s]).join(", ")}`
          );
        }

        // Run the stage with the user's directive
        const result = await orchestrator.runStage(stageName, {
          directive,
        });

        // Show result and prompt for action
        const action = await promptConfirmStage(stageName, result);
        switch (action.action) {
          case "confirm":
            await orchestrator.confirmStage(stageName);
            await runPipelineInteractive(orchestrator);
            break;
          case "redo":
          case "edit":
          case "skip":
            log.info("可稍后使用 `fictia start` 继续");
            break;
        }
      } catch (error) {
        log.error(`修改失败: ${error}`);
        process.exit(1);
      }
    });
}

/**
 * List stages with existing output files and let the user pick one.
 */
async function pickStage(
  orchestrator: Orchestrator
): Promise<StageName | null> {
  const stateTracker = orchestrator.getStateTracker();
  const choices: { name: string; value: StageName }[] = [];

  for (const def of PIPELINE_DEFINITIONS) {
    const state = stateTracker.getState(def.name);
    if (state.status === "not_started") continue;

    const output = await orchestrator.getStageOutput(def.name);
    if (output && output.filesWritten.length > 0) {
      const icon = STATUS_ICONS[state.status] ?? "○";
      choices.push({
        name: `${icon} ${def.label}`,
        value: def.name,
      });
    }
  }

  if (choices.length === 0) {
    log.error("没有可修改的产出。请先运行 `fictia start` 生成内容。");
    return null;
  }

  const { stage } = await inquirer.prompt([
    {
      type: "list",
      name: "stage",
      message: "选择要修改的阶段:",
      choices,
    },
  ]);

  return stage;
}

/**
 * Map a user-facing target name to a pipeline stage name.
 */
function resolveTargetToStage(target: string): StageName | null {
  // Direct stage name match
  if (STAGE_LABELS[target as StageName]) {
    return target as StageName;
  }

  // Chapter targets
  if (/^ch\d+$/i.test(target)) {
    return "chapters";
  }

  // Common aliases
  const aliases: Record<string, StageName> = {
    genre: "genre_analysis",
    analysis: "genre_analysis",
    arch: "architecture",
    blueprint: "architecture",
    style: "style",
    art: "art_design",
    narrative: "narrative_weave",
    weave: "narrative_weave",
    world: "world",
    character: "characters",
    characters: "characters",
    story: "story",
    outline: "story",
    chapter: "chapters",
    chapters: "chapters",
    editor: "editor",
    review: "editor",
    consistency: "consistency",
    check: "consistency",
  };

  return aliases[target.toLowerCase()] ?? null;
}
