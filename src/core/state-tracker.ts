import * as fs from "fs/promises";
import * as path from "path";
import { parseYaml, dumpYaml } from "../utils/yaml.js";

import type { Project, StageState, StageStatus } from "../schemas/project.js";
import type { StageName } from "../agents/base-agent.js";

export class StateTracker {
  private projectDir: string;
  private state: Record<string, StageState>;

  constructor(projectDir: string) {
    this.projectDir = projectDir;
    this.state = {};
  }

  async load(): Promise<void> {
    try {
      const content = await fs.readFile(
        path.join(this.projectDir, "project.yaml"),
        "utf-8"
      );
      const project = parseYaml<Project>(content);
      this.state = project.pipeline ?? {};
    } catch {
      this.state = {};
    }
  }

  getState(stageName: string): StageState {
    return this.state[stageName] ?? { status: "not_started" };
  }

  getAllStates(): Record<string, StageState> {
    return { ...this.state };
  }

  async updateState(
    stageName: StageName | string,
    update: Partial<StageState>
  ): Promise<void> {
    this.state[stageName] = {
      ...this.state[stageName],
      ...update,
    };
    await this.save();
  }

  getConfirmedStages(): string[] {
    return Object.entries(this.state)
      .filter(([, s]) => s.status === "confirmed")
      .map(([name]) => name);
  }

  getNextPendingStage(): string | null {
    const order: StageName[] = [
      "genre_analysis",
      "architecture",
      "style",
      "art_design",
      "narrative_weave",
      "world",
      "characters",
      "story",
      "chapters",
      "editor",
      "consistency",
    ];
    for (const stage of order) {
      const s = this.getState(stage);
      if (s.status === "not_started" || s.status === "needs_update" || s.status === "failed") {
        return stage;
      }
    }
    return null;
  }

  getInProgressStage(): string | null {
    for (const [name, s] of Object.entries(this.state)) {
      if (s.status === "in_progress") return name;
    }
    return null;
  }

  getFailedStage(): string | null {
    for (const [name, s] of Object.entries(this.state)) {
      if (s.status === "failed") return name;
    }
    return null;
  }

  getProgress(): { confirmed: number; total: number; percentage: number } {
    const cp = this._chapterProgress;
    const hasChapters = cp && cp.total > 0;

    // confirmed: all confirmed stages except "chapters" (avoid double count with chapter files)
    const stageConfirmed = Object.entries(this.state).filter(
      ([name, s]) => s.status === "confirmed" && !(hasChapters && name === "chapters")
    ).length;

    const confirmed = stageConfirmed + (hasChapters ? cp.written : 0);
    const total = (hasChapters ? 10 : 11) + (hasChapters ? cp.total : 0);

    return {
      confirmed,
      total,
      percentage: total > 0 ? Math.round((confirmed / total) * 100) : 0,
    };
  }

  private _chapterProgress: { written: number; total: number } | null = null;

  async getChapterProgress(): Promise<{ written: number; total: number }> {
    // Total: count .md files in outline/chapters/
    const total = await this.countMdFiles(path.join(this.projectDir, "outline", "chapters"));

    // Written: count .md files across all chapters/act-*/ directories
    let written = 0;
    try {
      const acts = await fs.readdir(path.join(this.projectDir, "chapters"), { withFileTypes: true });
      for (const act of acts) {
        if (act.isDirectory() && act.name.startsWith("act-")) {
          written += await this.countMdFiles(path.join(this.projectDir, "chapters", act.name));
        }
      }
    } catch {
      // chapters/ doesn't exist yet
    }

    this._chapterProgress = { written, total };
    return { written, total };
  }

  private async countMdFiles(dirPath: string): Promise<number> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      return entries.filter(e => e.isFile() && e.name.endsWith(".md")).length;
    } catch {
      return 0;
    }
  }

  private async save(): Promise<void> {
    const projectPath = path.join(this.projectDir, "project.yaml");
    try {
      const content = await fs.readFile(projectPath, "utf-8");
      const project = parseYaml<Project>(content);
      project.pipeline = this.state as any;
      project.last_modified = new Date().toISOString();
      await fs.writeFile(projectPath, dumpYaml(project), "utf-8");
    } catch {
      // project.yaml doesn't exist yet
    }
  }
}
