import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createFullTools } from "../tools/index.js";
import {
  buildNarrativeWeaveSummary,
  buildArtDesignSummary,
  buildWorldQuickRef,
} from "../utils/context-extractor.js";
import type { Model } from "@earendil-works/pi-ai";

export class StoryDesignerAgent extends FictiaAgentBase {
  protected stageName = "story" as const;
  protected agentName = "story-designer";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createFullTools(projectDir));
  }

  getInputFiles(): string[] {
    return [
      "blueprint.md",
      "art-design.md",
      "narrative-weave.md",
      "world/setting.md",
      "world/rules.md",
    ];
  }

  getOutputFiles(): string[] {
    return ["outline/act-1.md", "outline/act-2.md", "outline/act-3.md", "outline/chapters/*.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();

    // Load compressed context (style-guide is already in system prompt)
    const blueprint = await this.readProjectFile("blueprint.md");
    const artDesign = await this.readProjectFile("art-design.md");
    const narrativeWeave = await this.readProjectFile("narrative-weave.md");
    const worldSetting = await this.readProjectFile("world/setting.md");
    const worldRules = await this.readProjectFile("world/rules.md");
    const characterRegistry = await this.loadCharacterRegistry();

    const contextParts: string[] = [];
    if (blueprint) contextParts.push(`## blueprint.md\n\n${blueprint}`);
    if (artDesign) contextParts.push(`## art-design.md（概览）\n\n${buildArtDesignSummary(artDesign)}`);
    if (narrativeWeave) contextParts.push(`## narrative-weave.md（概览）\n\n${buildNarrativeWeaveSummary(narrativeWeave)}`);
    const worldRef = buildWorldQuickRef(worldSetting, worldRules);
    if (worldRef) contextParts.push(`## 世界观速查\n\n${worldRef}`);
    contextParts.push(`## 角色总览\n\n${characterRegistry}`);
    const context = contextParts.join("\n\n---\n\n");

    let input: string;
    if (options?.isRedo) {
      const existingOutlines = await this.readProjectFile("outline/act-1.md");
      input = `## 重新设计故事大纲

### 当前大纲（部分）
${existingOutlines}

### 全部前置产出
${context}

如需查看某个角色的详细设定，请使用 get_character 工具。
如需查看完整设定文件，请使用 read_project_file。

### 用户修改要求
${options.userDirective ?? "请重新审视故事大纲"}

使用 read_project_file 读取现有大纲，使用 write_project_file 写入更新。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const target = options?.incrementalTarget ?? "outline/act-1.md";
      const current = await this.readProjectFile(target);
      input = `## 修改故事大纲

### 目标文件: ${target}

### 当前内容
${current}

### 全部前置产出
${context}

如需查看某个角色的详细设定，请使用 get_character 工具。
如需查看完整设定文件，请使用 read_project_file。

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整某章大纲、修改场景安排、补充风格提示），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新设计整体故事结构，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 设计故事大纲

### 全部前置产出
${context}

如需查看某个角色的详细设定，请使用 get_character 工具。
如需查看完整设定文件，请使用 read_project_file。

请设计完整的故事大纲：

### 1. 各幕概要 (outline/act-1.md, act-2.md, act-3.md)
- 幕编号和名称
- 包含的章节
- 幕级概要

### 2. 各章详细大纲 (outline/chapters/ch01.md, ch02.md, ...)
每章包含：
- 章节号、标题、POV、场景
- 场景列表（地点、角色、目的、事件、情感弧线）
- weave_notes：明确标注本章需要执行的伏笔/支线/彩蛋指令（从 narrative-weave.md 的 weave_schedule 获取）
- 目标字数
- 风格提示
- 连续性检查点

**重要**：请逐章写入，每章使用一次 write_project_file。先写 act 概要，再写各章大纲。`;
    }

    const output = await this.runAgent(systemPrompt, input, "high");

    return {
      output,
      filesWritten: ["outline/*.md"],
      success: true,
    };
  }
}
