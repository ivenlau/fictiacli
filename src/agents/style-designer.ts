import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class StyleDesignerAgent extends FictiaAgentBase {
  protected stageName = "style" as const;
  protected agentName = "style-designer";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return ["genre-analysis.md", "blueprint.md"];
  }

  getOutputFiles(): string[] {
    return ["style-guide.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const genreAnalysis = await this.readProjectFile("genre-analysis.md");
    const blueprint = await this.readProjectFile("blueprint.md");

    let input: string;
    if (options?.isRedo) {
      const current = await this.readProjectFile("style-guide.md");
      input = `## 重新设计风格

### 当前风格指南
${current}

### 题材分析
${genreAnalysis}

### 架构设计
${blueprint}

### 用户修改要求
${options.userDirective ?? "请重新审视风格设计"}

请重新设计风格指南。使用 write_project_file 写入 style-guide.md。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const current = await this.readProjectFile("style-guide.md");
      input = `## 修改风格指南

### 当前风格指南
${current}

### 题材分析
${genreAnalysis}

### 架构设计
${blueprint}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整语言风格、修改对话规范、补充文学手法），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新设计整体风格体系，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 设计小说风格

### 题材分析
${genreAnalysis}

### 架构设计
${blueprint}

请设计完整的小说风格指南，包括：
1. 叙事视角（主视角、辅助视角）
2. 语言风格（基调、句式偏好、对话风格）
3. 文学手法偏好（允许、限制、禁止）
4. 节奏规范（战斗、日常、转折场景）
5. 参考风格（附 2-3 段示范文本）

使用 write_project_file 将产出写入 style-guide.md。`;
    }

    const output = await this.runAgent(systemPrompt, input, "high");

    return {
      output,
      filesWritten: ["style-guide.md"],
      success: true,
    };
  }
}
