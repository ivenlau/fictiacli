import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class ArtDirectorAgent extends FictiaAgentBase {
  protected stageName = "art_design" as const;
  protected agentName = "art-director";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return ["genre-analysis.md", "blueprint.md", "style-guide.md"];
  }

  getOutputFiles(): string[] {
    return ["art-design.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const context = await this.buildContext(this.getInputFiles());

    let input: string;
    if (options?.isRedo) {
      const current = await this.readProjectFile("art-design.md");
      input = `## 重新设计艺术方案

### 当前艺术设计
${current}

### 前置产出
${context}

### 用户修改要求
${options.userDirective ?? "请重新审视艺术设计"}

使用 write_project_file 写入 art-design.md。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const current = await this.readProjectFile("art-design.md");
      input = `## 修改艺术设计

### 当前艺术设计
${current}

### 前置产出
${context}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整某个意象、修改情感节拍、补充叙事技巧），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新设计整体艺术方案，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 设计小说艺术方案

### 前置产出
${context}

请设计完整的小说艺术方案，包括：
1. 意象体系（核心意象、反复出现的象征符号及其含义和使用章节）
2. 情感节拍（每章的目标情感）
3. 叙事技巧（回忆穿插、不可靠叙述者等，不含伏笔——伏笔由叙事编织师负责）

使用 write_project_file 将产出写入 art-design.md。`;
    }

    const output = await this.runAgent(systemPrompt, input, "high");

    return {
      output,
      filesWritten: ["art-design.md"],
      success: true,
    };
  }
}
