import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class ArchitectAgent extends FictiaAgentBase {
  protected stageName = "architecture" as const;
  protected agentName = "architect";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return ["genre-analysis.md"];
  }

  getOutputFiles(): string[] {
    return ["blueprint.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const genreAnalysis = await this.readProjectFile("genre-analysis.md");

    let input: string;
    if (options?.isRedo) {
      const current = await this.readProjectFile("blueprint.md");
      input = `## 重新设计架构

### 当前架构
${current}

### 题材分析
${genreAnalysis}

### 用户修改要求
${options.userDirective ?? "请重新审视架构设计"}

使用 read_project_file 读取项目文件，使用 write_project_file 写入 blueprint.md。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const current = await this.readProjectFile("blueprint.md");
      input = `## 修改架构设计

### 当前架构
${current}

### 题材分析
${genreAnalysis}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整某幕章节分配、修改某个情节点、补充节奏策略），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新设计整体架构，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 设计小说架构

### 题材分析
${genreAnalysis}

请读取 project.yaml 了解目标字数和卷数，然后设计完整的小说架构：
1. 选择叙事结构（三幕式/英雄之旅/起承转合等）
2. 设计各幕的章节分配和目标字数
3. 规划关键情节点
4. 设计节奏策略（高潮、低谷、喘息）

使用 write_project_file 将产出写入 blueprint.md。`;
    }

    const output = await this.runAgent(systemPrompt, input, "high");

    return {
      output,
      filesWritten: ["blueprint.md"],
      success: true,
    };
  }
}
