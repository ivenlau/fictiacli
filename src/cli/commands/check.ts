import type { Command } from "commander";
import chalk from "chalk";
import { Orchestrator } from "../../core/orchestrator.js";
import { log } from "../../utils/logger.js";
import { resolveProjectDir } from "../utils/project-resolver.js";
import type { StageName } from "../../agents/base-agent.js";

export function registerCheckCommand(program: Command): void {
  program
    .command("check")
    .description("运行全局一致性校验")
    .action(async () => {
      try {
        const projectDir = await resolveProjectDir();
        const orchestrator = new Orchestrator(projectDir);
        await orchestrator.init();

        log.info("运行一致性校验...");

        const result = await orchestrator.runStage("consistency" as StageName);

        console.log();
        console.log(chalk.bold("一致性校验结果:"));
        console.log(result.output);

        if (result.success) {
          log.success("一致性校验通过");
        } else {
          log.warn("发现问题，请查看上方报告");
        }
      } catch (error) {
        log.error(`校验失败: ${error}`);
        process.exit(1);
      }
    });
}
