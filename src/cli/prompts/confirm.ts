import inquirer from "inquirer";
import chalk from "chalk";
import type { AgentRunResult } from "../../agents/base-agent.js";
import type { StageName } from "../../agents/base-agent.js";
import { STAGE_LABELS } from "../../core/pipeline.js";
import { promptMultilineInput } from "./multiline-input.js";

export interface ConfirmAction {
  action: "confirm" | "redo" | "edit" | "skip";
  directive?: string;
}

/**
 * Show agent output and prompt user for action.
 */
export async function promptConfirmStage(
  stageName: StageName,
  result: AgentRunResult
): Promise<ConfirmAction> {
  console.log();
  log.divider();
  console.log(chalk.bold(`阶段: ${STAGE_LABELS[stageName]}`));
  log.divider();

  if (result.filesWritten.length > 0) {
    console.log(chalk.dim("产出文件:"));
    for (const file of result.filesWritten) {
      console.log(chalk.dim(`  - ${file}`));
    }
    console.log();
  }

  if (result.output) {
    console.log(result.output);
    console.log();
  }

  const { action } = await inquirer.prompt([
    {
      type: "list",
      name: "action",
      message: `请选择操作:`,
      choices: [
        { name: "✔ 确认并继续", value: "confirm" },
        { name: "↺ 重新生成", value: "redo" },
        { name: "✎ 指导修改", value: "edit" },
        { name: "→ 跳过 (稍后处理)", value: "skip" },
      ],
    },
  ]);

  if (action === "edit") {
    const directive = await promptMultilineInput("请输入修改指导意见");
    if (!directive) {
      // User left it empty or pressed Esc — go back to the menu
      return promptConfirmStage(stageName, result);
    }
    return { action, directive };
  }

  return { action };
}

const log = {
  divider: () => console.log(chalk.dim("─".repeat(60))),
};
