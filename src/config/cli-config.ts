import * as path from "path";
import * as os from "os";
import { readFileSafe, writeFile } from "../utils/file.js";
import { parseYaml, dumpYaml } from "../utils/yaml.js";
import type { AgentModelConfig } from "./agent-models.js";

export interface CliConfig {
  agent_config?: Record<string, {
    provider?: string;
    model?: string;
    thinkingLevel?: string;
    baseUrl?: string;
    apiKeyEnv?: string;
  }>;
}

function getConfigPath(): string {
  return path.join(os.homedir(), ".fictia", "config.yaml");
}

export async function loadCliConfig(): Promise<CliConfig> {
  const content = await readFileSafe(getConfigPath());
  if (!content) return {};
  return parseYaml<CliConfig>(content);
}

export async function saveCliConfig(config: CliConfig): Promise<void> {
  await writeFile(getConfigPath(), dumpYaml(config));
}

export async function getAgentConfig(agentName: string): Promise<AgentModelConfig | undefined> {
  const config = await loadCliConfig();
  const override = config.agent_config?.[agentName];
  if (!override) return undefined;

  const result: AgentModelConfig = {
    provider: override.provider ?? "anthropic",
    modelId: override.model ?? "",
    thinkingLevel: (override.thinkingLevel as any) ?? "medium",
  };
  if (override.baseUrl) result.baseUrl = override.baseUrl;
  if (override.apiKeyEnv) result.apiKeyEnv = override.apiKeyEnv;
  return result;
}

export async function setAgentConfig(
  agentName: string,
  config: { provider: string; model: string; baseUrl?: string; apiKeyEnv?: string }
): Promise<void> {
  const cliConfig = await loadCliConfig();
  if (!cliConfig.agent_config) {
    cliConfig.agent_config = {};
  }
  cliConfig.agent_config[agentName] = {
    provider: config.provider,
    model: config.model,
  };
  if (config.baseUrl) cliConfig.agent_config[agentName].baseUrl = config.baseUrl;
  if (config.apiKeyEnv) cliConfig.agent_config[agentName].apiKeyEnv = config.apiKeyEnv;
  await saveCliConfig(cliConfig);
}
