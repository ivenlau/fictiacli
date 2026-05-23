import type { StageName } from "../agents/base-agent.js";
import type { StateTracker } from "./state-tracker.js";

/**
 * Propagation rules: when a stage is modified, which downstream stages need re-processing.
 */
const PROPAGATION_RULES: Record<StageName, StageName[]> = {
  genre_analysis: [
    "architecture",
    "style",
    "art_design",
    "narrative_weave",
    "world",
    "characters",
    "story",
    "chapters",
  ],
  architecture: ["narrative_weave", "story", "chapters"],
  style: ["chapters", "editor"],
  art_design: ["narrative_weave", "characters", "story", "chapters"],
  narrative_weave: ["characters", "story", "chapters"],
  world: ["characters", "story", "chapters"],
  characters: ["story", "chapters"],
  story: ["chapters"],
  chapters: ["consistency"],
  editor: [],
  consistency: [],
};

export class UpdatePropagator {
  private stateTracker: StateTracker;

  constructor(stateTracker: StateTracker) {
    this.stateTracker = stateTracker;
  }

  /**
   * Get all downstream stages that need re-processing when a stage is modified.
   * Uses BFS to propagate transitively.
   */
  getAffectedStages(modifiedStage: StageName): StageName[] {
    const affected = new Set<StageName>();
    const queue: StageName[] = [modifiedStage];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const downstream = PROPAGATION_RULES[current] ?? [];

      for (const stage of downstream) {
        if (!affected.has(stage)) {
          const state = this.stateTracker.getState(stage);
          if (
            state.status === "confirmed" ||
            state.status === "needs_update"
          ) {
            affected.add(stage);
            queue.push(stage);
          }
        }
      }
    }

    return Array.from(affected);
  }

  /**
   * Mark all affected downstream stages as needs_update.
   */
  async propagate(modifiedStage: StageName): Promise<StageName[]> {
    const affected = this.getAffectedStages(modifiedStage);

    for (const stage of affected) {
      await this.stateTracker.updateState(stage, {
        status: "needs_update",
        reason: `上游阶段 "${modifiedStage}" 已修改`,
      });
    }

    return affected;
  }
}
