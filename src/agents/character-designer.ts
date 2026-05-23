import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class CharacterDesignerAgent extends FictiaAgentBase {
  protected stageName = "characters" as const;
  protected agentName = "character-designer";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return [
      "world/setting.md",
      "blueprint.md",
      "style-guide.md",
      "art-design.md",
      "narrative-weave.md",
    ];
  }

  getOutputFiles(): string[] {
    return [
      "characters/protagonist.md",
      "characters/antagonist.md",
      "characters/supporting/*.md",
      "characters/relationships.md",
    ];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const context = await this.buildContext(this.getInputFiles());

    let input: string;
    if (options?.isRedo) {
      const protagonist = await this.readProjectFile("characters/protagonist.md");
      const antagonist = await this.readProjectFile("characters/antagonist.md");
      const relationships = await this.readProjectFile("characters/relationships.md");
      input = `## 重新设计人物

### 当前人物设定
--- protagonist.md ---
${protagonist}
--- antagonist.md ---
${antagonist}
--- relationships.md ---
${relationships}

### 前置产出
${context}

### 用户修改要求
${options.userDirective ?? "请重新审视人物设计"}

使用 write_project_file 写入各角色文件。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const target = options?.incrementalTarget ?? "characters/protagonist.md";
      const current = await this.readProjectFile(target);
      input = `## 修改人物设定

### 目标文件: ${target}

### 当前内容
${current}

### 前置产出
${context}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整角色性格、修改背景细节、补充能力设定），请使用 \`edit_project_file\` 进行局部修改
- 如果需要大幅重写某个角色或重新设计人物关系，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 设计人物体系

### 前置产出
${context}

请设计完整的人物体系：

### 1. 主角 (characters/protagonist.md)
- 姓名、角色、年龄跨度
- 性格（核心特质、缺陷、成长弧线）
- 背景（出身、家庭、秘密）
- 能力（初始、最终、独特能力）
- 动机（表面、深层）
- 关键关系

### 2. 反派 (characters/antagonist.md)
- 同样详细程度
- 与主角的对立关系

### 3. 重要配角 (characters/supporting/*.md)
- 每个重要配角一个文件
- 确保支线设计中的配角都被覆盖

### 4. 人物关系图 (characters/relationships.md)
- 所有角色之间的关系
- 关系动态变化弧线
- 冲突矩阵

使用 write_project_file 分别写入各文件。`;
    }

    const output = await this.runAgent(systemPrompt, input, "high");

    return {
      output,
      filesWritten: [
        "characters/protagonist.md",
        "characters/antagonist.md",
        "characters/relationships.md",
      ],
      success: true,
    };
  }
}
