import * as path from "path";
import { ensureDir, writeFile } from "../utils/file.js";
import { dumpYaml } from "../utils/yaml.js";
import { DEFAULTS } from "../config/defaults.js";
import type { Project } from "../schemas/project.js";

export interface SingleBookOptions {
  name: string;
  author?: string;
  genre?: string;
  targetWords?: number;
}

/**
 * Create a single-book project skeleton.
 */
export async function createSingleBookProject(
  projectDir: string,
  options: SingleBookOptions
): Promise<void> {
  const dirs = [
    "characters/supporting",
    "outline/chapters",
    "chapters/act-1",
    "chapters/act-2",
    "chapters/act-3",
    "reviews",
    "world",
  ];

  for (const dir of dirs) {
    await ensureDir(path.join(projectDir, dir));
  }

  const project: Project = {
    name: options.name,
    author: options.author,
    created: new Date().toISOString(),
    last_modified: new Date().toISOString(),
    version: 1,
    genre: options.genre,
    target_words: options.targetWords ?? DEFAULTS.target_words,
    target_volumes: 1,
    chapter_target_words: DEFAULTS.chapter_target_words,
    pipeline: {},
    chapters: { total: 0, written: 0, confirmed: 0 },
  };

  await writeFile(
    path.join(projectDir, "project.yaml"),
    dumpYaml(project)
  );

  // Create placeholder markdown files
  const placeholders: Record<string, string> = {
    "genre-analysis.md": "# 题材分析\n\n> 等待 Genre Analyst Agent 生成\n",
    "blueprint.md": "# 架构蓝图\n\n> 等待 Architect Agent 生成\n",
    "style-guide.md": "# 风格指南\n\n> 等待 Style Designer Agent 生成\n",
    "art-design.md": "# 艺术设计\n\n> 等待 Art Director Agent 生成\n",
    "narrative-weave.md": "# 叙事编织\n\n> 等待 Narrative Weaver Agent 生成\n",
    "world/setting.md": "# 世界观设定\n\n> 等待 World Builder Agent 生成\n",
    "world/rules.md": "# 世界规则\n\n> 等待 World Builder Agent 生成\n",
    "world/timeline.md": "# 时间线\n\n> 等待 World Builder Agent 生成\n",
  };

  for (const [file, content] of Object.entries(placeholders)) {
    await writeFile(path.join(projectDir, file), content);
  }
}
