import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class WorldBuilderAgent extends FictiaAgentBase {
  protected stageName = "world" as const;
  protected agentName = "world-builder";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return ["genre-analysis.md", "blueprint.md", "art-design.md", "narrative-weave.md"];
  }

  getOutputFiles(): string[] {
    return ["world/setting.md", "world/rules.md", "world/timeline.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const context = await this.buildContext(this.getInputFiles());

    let input: string;
    if (options?.isRedo) {
      const setting = await this.readProjectFile("world/setting.md");
      const rules = await this.readProjectFile("world/rules.md");
      const timeline = await this.readProjectFile("world/timeline.md");
      input = `## 重新构建世界观

### 当前世界观
--- setting.md ---
${setting}
--- rules.md ---
${rules}
--- timeline.md ---
${timeline}

### 前置产出
${context}

### 用户修改要求
${options.userDirective ?? "请重新审视世界观设定"}

使用 write_project_file 分别写入 world/setting.md, world/rules.md, world/timeline.md。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const target = options?.incrementalTarget ?? "world/setting.md";
      const current = await this.readProjectFile(target);
      input = `## 修改世界观

### 目标文件: ${target}

### 当前内容
${current}

### 前置产出
${context}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整地理设定、修改某个规则、补充历史事件），请使用 \`edit_project_file\` 进行局部修改
- 如果需要大幅重写某个文件或整体重构世界观，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 构建世界观

### 前置产出
${context}

请构建完整的世界观，分三个文件：

### world/setting.md - 世界设定
- 世界名称
- 地理（大陆、区域、重要地点）
- 历史（纪元、重大事件）
- 社会（权力结构、经济、文化）

### world/rules.md - 规则体系
- 修炼/能力体系（阶段、突破规则、限制）
- 战斗体系
- 魔法/特殊能力体系
- 其他核心规则

### world/timeline.md - 时间线
- 按时间顺序列出重大历史事件
- 标注与故事相关的事件

使用 write_project_file 分别写入三个文件。`;
    }

    const output = await this.runAgent(systemPrompt, input, "medium");

    return {
      output,
      filesWritten: ["world/setting.md", "world/rules.md", "world/timeline.md"],
      success: true,
    };
  }
}
