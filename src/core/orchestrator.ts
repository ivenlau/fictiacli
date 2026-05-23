import { EventEmitter } from "events";
import * as path from "path";
import type { StageName, AgentRunResult, FictiaAgentBase } from "../agents/base-agent.js";
import { StateTracker } from "./state-tracker.js";
import { UpdatePropagator } from "./update-propagator.js";
import { PIPELINE_DEFINITIONS, STAGE_LABELS, type PipelineStage } from "./pipeline.js";
import { getAgentModel, resolveThinkingLevel } from "../config/model-registry.js";
import type { AgentModelConfig } from "../config/agent-models.js";
import { getAgentConfig } from "../config/cli-config.js";
import { log } from "../utils/logger.js";

// Agent imports
import { GenreAnalystAgent } from "../agents/genre-analyst.js";
import { ArchitectAgent } from "../agents/architect.js";
import { StyleDesignerAgent } from "../agents/style-designer.js";
import { ArtDirectorAgent } from "../agents/art-director.js";
import { NarrativeWeaverAgent } from "../agents/narrative-weaver.js";
import { WorldBuilderAgent } from "../agents/world-builder.js";
import { CharacterDesignerAgent } from "../agents/character-designer.js";
import { StoryDesignerAgent } from "../agents/story-designer.js";
import { ChapterWriterAgent } from "../agents/chapter-writer.js";
import { EditorAgent } from "../agents/editor.js";
import { ConsistencyCheckerAgent } from "../agents/consistency-checker.js";

export interface OrchestratorEvents {
  "stage:start": (stage: StageName) => void;
  "stage:output": (stage: StageName, result: AgentRunResult) => void;
  "stage:confirm-needed": (stage: StageName, result: AgentRunResult) => void;
  "stage:confirmed": (stage: StageName) => void;
  "stage:failed": (stage: StageName, error: string) => void;
  "pipeline:complete": () => void;
  "update:propagation": (affected: StageName[]) => void;
}

export class Orchestrator extends EventEmitter {
  private pipeline: PipelineStage[];
  private stateTracker: StateTracker;
  private updatePropagator: UpdatePropagator;
  private projectDir: string;

  constructor(projectDir: string) {
    super();
    this.projectDir = projectDir;
    this.stateTracker = new StateTracker(projectDir);
    this.updatePropagator = new UpdatePropagator(this.stateTracker);
    this.pipeline = [];
  }

  async init(): Promise<void> {
    await this.stateTracker.load();
    this.pipeline = await this.buildPipeline();
  }

  getStateTracker(): StateTracker {
    return this.stateTracker;
  }

  getProjectDir(): string {
    return this.projectDir;
  }

  /**
   * Build pipeline with agent instances.
   */
  private async buildPipeline(): Promise<PipelineStage[]> {
    const stages: PipelineStage[] = [];
    for (const def of PIPELINE_DEFINITIONS) {
      stages.push({
        ...def,
        agent: await this.createAgent(def.name),
      });
    }
    return stages;
  }

  /**
   * Create an agent instance for a given stage.
   */
  private async createAgent(stageName: StageName): Promise<FictiaAgentBase | null> {
    try {
      const agentName = stageNameToAgentName(stageName);
      const cliOverride = await getAgentConfig(agentName);
      const model = getAgentModel(agentName, cliOverride);
      switch (stageName) {
        case "genre_analysis":
          return new GenreAnalystAgent(this.projectDir, model);
        case "architecture":
          return new ArchitectAgent(this.projectDir, model);
        case "style":
          return new StyleDesignerAgent(this.projectDir, model);
        case "art_design":
          return new ArtDirectorAgent(this.projectDir, model);
        case "narrative_weave":
          return new NarrativeWeaverAgent(this.projectDir, model);
        case "world":
          return new WorldBuilderAgent(this.projectDir, model);
        case "characters":
          return new CharacterDesignerAgent(this.projectDir, model);
        case "story":
          return new StoryDesignerAgent(this.projectDir, model);
        case "chapters":
          return new ChapterWriterAgent(this.projectDir, model);
        case "editor":
          return new EditorAgent(this.projectDir, model);
        case "consistency":
          return new ConsistencyCheckerAgent(this.projectDir, model);
        default:
          return null;
      }
    } catch (error) {
      log.warn(`无法为阶段 "${stageName}" 创建 agent: ${error}`);
      return null;
    }
  }

  /**
   * Start the pipeline from the first pending stage.
   */
  async start(): Promise<AgentRunResult | null> {
    const nextStage = this.stateTracker.getNextPendingStage();
    if (!nextStage) {
      this.emit("pipeline:complete");
      return null;
    }
    return this.runStage(nextStage as StageName);
  }

  /**
   * Run a specific stage.
   */
  async runStage(
    stageName: StageName,
    options?: { redo?: boolean; directive?: string; incrementalTarget?: string }
  ): Promise<AgentRunResult> {
    const stage = this.getStage(stageName);
    if (!stage.agent) {
      throw new Error(`阶段 "${STAGE_LABELS[stageName]}" 的 agent 未初始化`);
    }

    // Check dependencies
    const unmetDeps = this.checkDependencies(stage);
    if (unmetDeps.length > 0) {
      throw new Error(
        `阶段 "${STAGE_LABELS[stageName]}" 的前置依赖未满足: ${unmetDeps.map(d => STAGE_LABELS[d]).join(", ")}`
      );
    }

    this.emit("stage:start", stageName);
    const workItem = await stage.agent.getNextWorkItem();
    const workLabel = workItem ? ` (${workItem})` : "";
    log.agent(stageNameToAgentName(stageName), `开始运行${workLabel}...`);
    await this.stateTracker.updateState(stageName, { status: "in_progress" });

    try {
      const result = await stage.agent.run({
        isRedo: options?.redo,
        userDirective: options?.directive,
        incrementalTarget: options?.incrementalTarget,
      });

      this.emit("stage:output", stageName, result);
      this.emit("stage:confirm-needed", stageName, result);
      return result;
    } catch (error) {
      const errorMsg = String(error);
      await this.stateTracker.updateState(stageName, {
        status: "failed",
        reason: errorMsg,
      });
      this.emit("stage:failed", stageName, errorMsg);
      throw error;
    }
  }

  /**
   * Confirm the current stage. For incremental stages, checks if there's
   * more work to do — if so, keeps the stage in_progress and returns true.
   */
  async confirmStage(stageName: StageName): Promise<boolean> {
    const stage = this.getStage(stageName);

    if (stage.canRunIncremental && stage.agent) {
      const moreWork = await stage.agent.hasMoreWork();
      if (moreWork) {
        log.info(`阶段 "${STAGE_LABELS[stageName]}" 仍有剩余工作，继续...`);
        return true;
      }
    }

    await this.stateTracker.updateState(stageName, {
      status: "confirmed",
      confirmedAt: new Date().toISOString(),
    });
    this.emit("stage:confirmed", stageName);
    log.success(`阶段 "${STAGE_LABELS[stageName]}" 已确认`);
    return false;
  }

  /**
   * Reset a failed stage to not_started so it can be retried.
   */
  async resetStage(stageName: StageName): Promise<void> {
    await this.stateTracker.updateState(stageName, {
      status: "not_started",
      reason: undefined,
    });
  }

  /**
   * Handle modification of a stage's output — propagate updates.
   */
  async onStageModified(
    stageName: StageName,
    directive: string
  ): Promise<StageName[]> {
    const affected = await this.updatePropagator.propagate(stageName);
    if (affected.length > 0) {
      this.emit("update:propagation", affected);
      log.warn(
        `以下阶段需要更新: ${affected.map(s => STAGE_LABELS[s]).join(", ")}`
      );
    }
    return affected;
  }

  /**
   * Get the existing output for a stage (reads output files from disk).
   * Returns null if no output files exist.
   */
  async getStageOutput(stageName: StageName): Promise<AgentRunResult | null> {
    const stage = this.getStage(stageName);
    if (!stage.agent) return null;

    const outputFiles = stage.agent.getOutputFiles();
    const fs = await import("fs/promises");
    const existingFiles: string[] = [];
    const outputParts: string[] = [];

    for (const file of outputFiles) {
      const filePath = path.join(this.projectDir, file);
      try {
        const content = await fs.readFile(filePath, "utf-8");
        if (content.trim() && !isPlaceholderContent(content)) {
          existingFiles.push(file);
          outputParts.push(content);
        }
      } catch {
        // File doesn't exist
      }
    }

    if (existingFiles.length === 0) return null;

    return {
      output: outputParts.join("\n\n---\n\n"),
      filesWritten: existingFiles,
      success: true,
    };
  }

  /**
   * Resume from last state.
   */
  async resume(): Promise<AgentRunResult | null> {
    await this.stateTracker.load();

    // Find in-progress stage
    const inProgress = this.stateTracker.getInProgressStage();
    if (inProgress) {
      log.info(`恢复阶段: ${STAGE_LABELS[inProgress as StageName]}`);
      return this.runStage(inProgress as StageName, { redo: true });
    }

    // Find first needs_update stage
    const next = this.stateTracker.getNextPendingStage();
    if (next) {
      const state = this.stateTracker.getState(next);
      if (state.status === "needs_update") {
        log.info(`阶段 "${STAGE_LABELS[next as StageName]}" 需要更新`);
        return this.runStage(next as StageName, { redo: true });
      }
      return this.start();
    }

    this.emit("pipeline:complete");
    return null;
  }

  private getStage(name: StageName): PipelineStage {
    const stage = this.pipeline.find(s => s.name === name);
    if (!stage) throw new Error(`未知阶段: ${name}`);
    return stage;
  }

  private checkDependencies(stage: PipelineStage): StageName[] {
    return stage.dependsOn.filter(dep => {
      const state = this.stateTracker.getState(dep);
      return state.status !== "confirmed";
    });
  }
}

/**
 * Map stage name to agent name for model resolution.
 */
function stageNameToAgentName(stage: StageName): string {
  const map: Record<StageName, string> = {
    genre_analysis: "genre-analyst",
    architecture: "architect",
    style: "style-designer",
    art_design: "art-director",
    narrative_weave: "narrative-weaver",
    world: "world-builder",
    characters: "character-designer",
    story: "story-designer",
    chapters: "chapter-writer",
    editor: "editor",
    consistency: "consistency-checker",
  };
  return map[stage];
}

/**
 * Detect placeholder content generated during project init.
 * Matches files that only contain a title and a single blockquote line.
 */
function isPlaceholderContent(content: string): boolean {
  const body = content.replace(/^#[^\n]*\n*/, "").trim();
  if (!body) return true;
  return /^>/.test(body) && !body.includes("\n");
}
