import { getModel } from "@earendil-works/pi-ai";
import type { Model } from "@earendil-works/pi-ai";
import { DEFAULT_AGENT_MODELS, type AgentModelConfig } from "./agent-models.js";

/**
 * Provider presets — predefined provider + baseUrl combinations for common Chinese LLM providers.
 */
export interface ProviderPreset {
  /** Preset name (used in config) */
  provider: string;
  /** Built-in pi-ai provider to use (if available) */
  builtinProvider?: string;
  /** Custom baseUrl (only used when builtinProvider is not available) */
  baseUrl: string;
  apiKeyEnv: string;
  models: string[];
  description: string;
}

export const PROVIDER_PRESETS: Record<string, ProviderPreset> = {
  minimax: {
    provider: "minimax",
    baseUrl: "https://api.minimax.chat/v1",
    apiKeyEnv: "MINIMAX_API_KEY",
    models: ["MiniMax-M2.5", "MiniMax-M2.7"],
    description: "MiniMax (海螺AI) — 国内 OpenAI 兼容端点",
  },
  zhipu: {
    provider: "zhipu",
    builtinProvider: "zai",
    baseUrl: "https://open.bigmodel.cn/api/coding/paas/v4",
    apiKeyEnv: "ZAI_API_KEY",
    models: ["glm-4.7", "glm-5", "glm-5.1"],
    description: "智谱 GLM — Coding Plan 端点",
  },
  volcengine: {
    provider: "volcengine",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    apiKeyEnv: "ARK_API_KEY",
    models: ["doubao-seed-2-0-lite-260428", "doubao-seed-2-0-mini-260428"],
    description: "火山引擎 (字节) — 豆包大模型",
  },
};

/**
 * Try to resolve a preset config for a given provider name.
 */
export function resolvePreset(provider: string): ProviderPreset | undefined {
  return PROVIDER_PRESETS[provider];
}

/**
 * List all available presets.
 */
export function listPresets(): Record<string, ProviderPreset> {
  return PROVIDER_PRESETS;
}

/**
 * Resolve a model for a given agent, with optional project-level override.
 */
export function resolveModel(
  agentName: string,
  projectOverride?: AgentModelConfig
): { provider: string; modelId: string } {
  const config = projectOverride ?? DEFAULT_AGENT_MODELS[agentName];
  if (!config) {
    throw new Error(`No model configuration found for agent: ${agentName}`);
  }
  return { provider: config.provider, modelId: config.modelId };
}

/**
 * Get the thinking level for a given agent.
 */
export function resolveThinkingLevel(
  agentName: string,
  projectOverride?: AgentModelConfig
): string {
  const config = projectOverride ?? DEFAULT_AGENT_MODELS[agentName];
  return config?.thinkingLevel ?? "medium";
}

/**
 * Get a pi Model object for a given agent.
 */
export function getAgentModel(
  agentName: string,
  projectOverride?: AgentModelConfig
): Model<any> {
  const config = projectOverride ?? DEFAULT_AGENT_MODELS[agentName];
  if (!config) {
    throw new Error(`No model configuration found for agent: ${agentName}`);
  }

  const { provider, modelId, baseUrl } = config;

  // If custom baseUrl is specified explicitly, use it
  if (baseUrl) {
    return tryBuiltinOrCustom(provider, modelId, baseUrl);
  }

  // Check presets FIRST — presets have custom endpoints that override built-in defaults
  const preset = resolvePreset(provider);
  if (preset) {
    if (preset.builtinProvider) {
      try {
        const model = getModel(preset.builtinProvider as any, modelId as any);
        if (model) {
          // Keep original provider (for API key resolution) but override baseUrl
          return { ...model, baseUrl: preset.baseUrl } as Model<any>;
        }
      } catch {
        // Model not found in built-in provider
      }
    }
    // Fall back to custom model with preset baseUrl
    return createCustomModel(provider, modelId, preset.baseUrl);
  }

  // Try as a built-in provider directly (e.g. "anthropic", "openai", "zai")
  const model = getModel(provider as any, modelId as any);
  if (model) return model;

  throw new Error(
    `Model not found: ${provider}/${modelId}. ` +
    `Use --base-url for custom providers, or check available presets with: fictia config presets`
  );
}

/**
 * Try built-in model first, fall back to custom model with given baseUrl.
 */
function tryBuiltinOrCustom(
  provider: string,
  modelId: string,
  baseUrl: string
): Model<any> {
  try {
    const model = getModel(provider as any, modelId as any);
    if (model) {
      return { ...model, baseUrl } as Model<any>;
    }
  } catch {
    // Not a built-in provider
  }
  return createCustomModel(provider, modelId, baseUrl);
}

/**
 * Create a custom Model object for OpenAI-compatible APIs.
 */
function createCustomModel(
  provider: string,
  modelId: string,
  baseUrl: string
): Model<any> {
  return {
    id: modelId,
    name: `${provider}/${modelId}`,
    api: "openai-completions",
    provider: provider as any,
    baseUrl,
    reasoning: false,
    input: ["text"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 128000,
    maxTokens: 8192,
    compat: {
      supportsStrictMode: false,
    },
  };
}
