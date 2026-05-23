import type { ThinkingLevel } from "@earendil-works/pi-agent-core";

export interface AgentModelConfig {
  provider: string;
  modelId: string;
  thinkingLevel: ThinkingLevel;
  baseUrl?: string;
  apiKeyEnv?: string;
}

/**
 * Default model mapping for each agent.
 * Users can override via ~/.fictia/config.yaml agent_config.
 */
export const DEFAULT_AGENT_MODELS: Record<string, AgentModelConfig> = {
  "genre-analyst": {
    provider: "minimax",
    modelId: "MiniMax-M2.7",
    thinkingLevel: "medium",
  },
  "architect": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "style-designer": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "art-director": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "narrative-weaver": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "world-builder": {
    provider: "minimax",
    modelId: "MiniMax-M2.7",
    thinkingLevel: "medium",
  },
  "character-designer": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "story-designer": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "chapter-writer": {
    provider: "zhipu",
    modelId: "glm-5.1",
    thinkingLevel: "high",
  },
  "editor": {
    provider: "minimax",
    modelId: "MiniMax-M2.7",
    thinkingLevel: "medium",
  },
  "consistency-checker": {
    provider: "minimax",
    modelId: "MiniMax-M2.7",
    thinkingLevel: "medium",
  },
};

/**
 * Token budgets per agent (max input/output tokens).
 */
export const TOKEN_BUDGETS: Record<string, { maxInput: number; maxOutput: number }> = {
  "genre-analyst": { maxInput: 4000, maxOutput: 3000 },
  "architect": { maxInput: 8000, maxOutput: 5000 },
  "style-designer": { maxInput: 6000, maxOutput: 4000 },
  "art-director": { maxInput: 8000, maxOutput: 5000 },
  "narrative-weaver": { maxInput: 10000, maxOutput: 8000 },
  "world-builder": { maxInput: 10000, maxOutput: 8000 },
  "character-designer": { maxInput: 12000, maxOutput: 8000 },
  "story-designer": { maxInput: 15000, maxOutput: 10000 },
  "chapter-writer": { maxInput: 20000, maxOutput: 8000 },
  "editor": { maxInput: 10000, maxOutput: 3000 },
  "consistency-checker": { maxInput: 30000, maxOutput: 5000 },
};
