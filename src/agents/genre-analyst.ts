import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createStandardTools } from "../tools/index.js";
import type { Model } from "@earendil-works/pi-ai";

export class GenreAnalystAgent extends FictiaAgentBase {
  protected stageName = "genre_analysis" as const;
  protected agentName = "genre-analyst";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createStandardTools(projectDir));
  }

  getInputFiles(): string[] {
    return [];
  }

  getOutputFiles(): string[] {
    return ["genre-analysis.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();

    let input: string;
    if (options?.isRedo) {
      const current = await this.readProjectFile("genre-analysis.md");
      input = `## 重新进行题材分析

### 当前分析结果
${current}

### 用户修改要求
${options.userDirective ?? "请重新审视题材分析"}

请读取 project.yaml 中的 genre 和其他元数据，重新进行题材分析。
使用 read_project_file 读取项目文件，使用 write_project_file 写入产出。`;
    } else if (options?.incrementalTarget || options?.userDirective) {
      const current = await this.readProjectFile("genre-analysis.md");
      input = `## 修改题材分析

### 当前分析结果
${current}

### 用户修改要求
${options.userDirective}

请根据用户要求修改题材分析。

**修改策略选择：**
- 如果只是修改少量内容（措辞调整、补充细节、修正错误、添加/删除某个要点），请使用 \`edit_project_file\` 进行局部修改
- 如果需要大幅重写或调整整体结构，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      const projectYaml = await this.readProjectFile("project.yaml");
      input = `## 进行题材分析

### 项目信息
${projectYaml}

请根据项目信息进行题材分析。

分析要求：
1. 确定题材类型和子类型
2. 提取该题材的核心要素
3. 分析读者期待
4. 总结常见套路和模式
5. 探索创新空间
6. 可选：分析参考作品

如果项目包含 description（简介/核心创意），请重点围绕该创意展开分析。

使用 read_project_file 读取项目文件。
分析完成后，使用 write_project_file 将完整产出写入 genre-analysis.md。`;
    }

    const output = await this.runAgent(systemPrompt, input, "medium");

    return {
      output,
      filesWritten: ["genre-analysis.md"],
      success: true,
    };
  }
}
