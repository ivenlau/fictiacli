import type { Command } from "commander";
import chalk from "chalk";
import { log } from "../../utils/logger.js";
import { DEFAULT_AGENT_MODELS } from "../../config/agent-models.js";
import { listPresets } from "../../config/model-registry.js";
import { loadCliConfig, setAgentConfig } from "../../config/cli-config.js";

export function registerConfigCommand(program: Command): void {
  const configCmd = program
    .command("config")
    .description("查看/修改配置");

  configCmd
    .command("list")
    .description("列出所有 Agent 的模型配置")
    .action(async () => {
      const cliConfig = await loadCliConfig();
      console.log();
      console.log(chalk.bold("Agent 模型配置:"));
      console.log();

      for (const [agent, defaultConfig] of Object.entries(DEFAULT_AGENT_MODELS)) {
        const override = cliConfig.agent_config?.[agent];
        const provider = override?.provider ?? defaultConfig.provider;
        const modelId = override?.model ?? defaultConfig.modelId;
        const thinkingLevel = override?.thinkingLevel ?? defaultConfig.thinkingLevel;
        const baseUrl = override?.baseUrl ?? defaultConfig.baseUrl;
        const isOverridden = !!override;
        const tag = isOverridden ? chalk.yellow(" [自定义]") : "";
        const baseInfo = baseUrl ? ` baseUrl=${baseUrl}` : "";
        console.log(
          `  ${chalk.cyan(agent.padEnd(22))} ${provider}/${modelId} (${thinkingLevel})${baseInfo}${tag}`
        );
      }
      console.log();
    });

  configCmd
    .command("presets")
    .description("列出可用的 Provider 预置 (minimax/zhipu/volcengine)")
    .action(() => {
      const presets = listPresets();
      console.log();
      console.log(chalk.bold("可用 Provider 预置:"));
      console.log();
      for (const [name, preset] of Object.entries(presets)) {
        console.log(`  ${chalk.cyan(name.padEnd(14))} ${chalk.gray(preset.description)}`);
        console.log(`  ${"".padEnd(14)} Base URL: ${chalk.yellow(preset.baseUrl)}`);
        console.log(`  ${"".padEnd(14)} API Key:  ${chalk.yellow(preset.apiKeyEnv)}`);
        console.log(`  ${"".padEnd(14)} Models:   ${preset.models.join(", ")}`);
        console.log();
      }
      console.log(chalk.gray("用法: fictia config model <agent> <provider>/<model>"));
      console.log(chalk.gray("示例: fictia config model chapter-writer zhipu/glm-5"));
      console.log();
    });

  configCmd
    .command("model <agent> <model>")
    .description("为指定 Agent 设置模型 (如: fictia config model chapter-writer anthropic/claude-sonnet-4-6)")
    .option("--base-url <url>", "自定义 API Base URL (用于自部署等)")
    .option("--api-key-env <var>", "自定义 API Key 环境变量名")
    .action(async (agent: string, model: string, options: { baseUrl?: string; apiKeyEnv?: string }) => {
      try {
        const [provider, ...modelParts] = model.split("/");
        const modelId = modelParts.join("/");

        if (!provider || !modelId) {
          log.error("模型格式应为: provider/model-id (如: anthropic/claude-sonnet-4-6)");
          process.exit(1);
        }

        await setAgentConfig(agent, {
          provider,
          model: modelId,
          baseUrl: options.baseUrl,
          apiKeyEnv: options.apiKeyEnv,
        });

        log.success(`已将 ${agent} 的模型设置为 ${model}`);
        if (options.baseUrl) {
          log.info(`Base URL: ${options.baseUrl}`);
        }
        log.info(`配置文件: ~/.fictia/config.yaml`);
      } catch (error) {
        log.error(`配置失败: ${error}`);
        process.exit(1);
      }
    });

  configCmd
    .command("show")
    .description("显示当前 CLI 配置")
    .action(async () => {
      try {
        const cliConfig = await loadCliConfig();
        console.log();
        console.log(chalk.bold("CLI 配置 (~/.fictia/config.yaml):"));
        console.log();

        if (cliConfig.agent_config && Object.keys(cliConfig.agent_config).length > 0) {
          console.log(chalk.bold("  Agent 模型覆盖:"));
          for (const [agent, config] of Object.entries(cliConfig.agent_config)) {
            const parts = [`${config.provider ?? "?"}/${config.model ?? "?"}`];
            if (config.baseUrl) parts.push(`baseUrl=${config.baseUrl}`);
            if (config.apiKeyEnv) parts.push(`env=${config.apiKeyEnv}`);
            console.log(`    ${agent}: ${parts.join(" ")}`);
          }
        } else {
          console.log(chalk.gray("  尚无自定义配置，所有 Agent 使用默认模型"));
        }
        console.log();
      } catch (error) {
        log.error(`读取配置失败: ${error}`);
        process.exit(1);
      }
    });
}
