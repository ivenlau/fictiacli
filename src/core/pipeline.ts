import type { StageName } from "../agents/base-agent.js";
import type { FictiaAgentBase } from "../agents/base-agent.js";

export interface PipelineStage {
  name: StageName;
  label: string;
  agent: FictiaAgentBase | null;
  dependsOn: StageName[];
  autoTrigger?: boolean;
  canRunIncremental: boolean;
}

export const PIPELINE_DEFINITIONS: Omit<PipelineStage, "agent">[] = [
  {
    name: "genre_analysis",
    label: "题材分析",
    dependsOn: [],
    canRunIncremental: false,
  },
  {
    name: "architecture",
    label: "架构设计",
    dependsOn: ["genre_analysis"],
    canRunIncremental: false,
  },
  {
    name: "style",
    label: "风格设计",
    dependsOn: ["genre_analysis", "architecture"],
    canRunIncremental: false,
  },
  {
    name: "art_design",
    label: "艺术设计",
    dependsOn: ["genre_analysis", "architecture", "style"],
    canRunIncremental: false,
  },
  {
    name: "narrative_weave",
    label: "叙事编织",
    dependsOn: ["genre_analysis", "architecture", "art_design", "style"],
    canRunIncremental: false,
  },
  {
    name: "world",
    label: "世界观构建",
    dependsOn: ["genre_analysis", "architecture", "art_design", "narrative_weave"],
    canRunIncremental: true,
  },
  {
    name: "characters",
    label: "人物设计",
    dependsOn: ["world", "architecture", "style", "art_design", "narrative_weave"],
    canRunIncremental: true,
  },
  {
    name: "story",
    label: "故事设计",
    dependsOn: ["architecture", "art_design", "narrative_weave", "world", "characters"],
    canRunIncremental: true,
  },
  {
    name: "chapters",
    label: "章节写作",
    dependsOn: ["style", "art_design", "narrative_weave", "world", "characters", "story"],
    canRunIncremental: true,
  },
  {
    name: "editor",
    label: "编辑审核",
    dependsOn: ["chapters", "style"],
    autoTrigger: true,
    canRunIncremental: true,
  },
  {
    name: "consistency",
    label: "一致性校验",
    dependsOn: ["chapters"],
    canRunIncremental: true,
  },
];

/**
 * Map from stage name to human-readable label.
 */
export const STAGE_LABELS: Record<StageName, string> = Object.fromEntries(
  PIPELINE_DEFINITIONS.map(d => [d.name, d.label])
) as Record<StageName, string>;

/**
 * Get the definition for a specific stage.
 */
export function getStageDefinition(
  name: StageName
): Omit<PipelineStage, "agent"> | undefined {
  return PIPELINE_DEFINITIONS.find(d => d.name === name);
}
