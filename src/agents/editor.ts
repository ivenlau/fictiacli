import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createFullTools } from "../tools/index.js";
import {
  buildNarrativeWeaveSummary,
  buildArtDesignSummary,
  buildWorldQuickRef,
} from "../utils/context-extractor.js";
import { listFiles } from "../utils/file.js";
import * as path from "path";
import type { Model } from "@earendil-works/pi-ai";

export class EditorAgent extends FictiaAgentBase {
  protected stageName = "editor" as const;
  protected agentName = "editor";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createFullTools(projectDir));
  }

  getInputFiles(): string[] {
    return [
      "art-design.md",
      "narrative-weave.md",
      "world/setting.md",
      "world/rules.md",
    ];
  }

  getOutputFiles(): string[] {
    return ["reviews/ch*-review.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const chapterToReview = options?.incrementalTarget ?? (await this.findLatestChapter());
    if (!chapterToReview) {
      return {
        output: "没有找到需要审核的章节",
        filesWritten: [],
        success: true,
      };
    }
    return this.reviewChapter(chapterToReview, options);
  }

  async reviewChapter(
    chapterPath: string,
    options?: AgentRunOptions
  ): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    const chapterContent = await this.readProjectFile(chapterPath);

    // Load compressed context (style-guide is already in system prompt)
    const artDesign = await this.readProjectFile("art-design.md");
    const narrativeWeave = await this.readProjectFile("narrative-weave.md");
    const worldSetting = await this.readProjectFile("world/setting.md");
    const worldRules = await this.readProjectFile("world/rules.md");
    const characterRegistry = await this.loadCharacterRegistry();

    const contextParts: string[] = [];
    if (artDesign) contextParts.push(`## art-design.md（概览）\n\n${buildArtDesignSummary(artDesign)}`);
    if (narrativeWeave) contextParts.push(`## narrative-weave.md（概览）\n\n${buildNarrativeWeaveSummary(narrativeWeave)}`);
    const worldRef = buildWorldQuickRef(worldSetting, worldRules);
    if (worldRef) contextParts.push(`## 世界观速查\n\n${worldRef}`);
    contextParts.push(`## 角色总览\n\n${characterRegistry}`);
    const context = contextParts.join("\n\n---\n\n");

    const chapterName = chapterPath.split("/").pop()?.replace(".md", "") ?? "unknown";
    const reviewPath = `reviews/${chapterName}-review.md`;

    let input: string;
    if (options?.userDirective) {
      const currentReview = await this.readProjectFile(reviewPath);
      input = `## 修改审核报告

### 当前审核报告 (${reviewPath})
${currentReview}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整评分、补充问题、修正描述），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新审核整个章节，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 审核章节

### 待审核章节 (${chapterPath})
${chapterContent}

### 设定概览（用于交叉校验）
${context}

如需对照某个角色的详细设定进行审核，请使用 get_character 工具（默认返回压缩参考卡，传入 detail_level="full" 可获取完整文件）。
如需查看完整设定文件，请使用 read_project_file。

请从以下维度审核本章，每个维度给出 1-10 分：
1. 文学质量（语言流畅度、用词精准度、修辞手法）
2. 风格一致性（是否偏离 style-guide.md）
3. 设定准确性（世界观、术语、力量体系是否与设定一致）
4. 人物一致性（对话和行为是否符合角色设定）
5. 情节逻辑（事件因果、决策合理性）
6. 节奏把控（紧张与舒缓交替、是否有拖沓或仓促）
7. 叙事编织达成度（伏笔/支线/彩蛋是否执行到位）

综合评分：A/B/C/D（A=优秀 B=良好 C=需要修改 D=需要重写）

输出格式要求：
- 总体评价和一句话评语
- 7 维度评分表
- 问题清单（按严重/一般/细节三级分类，每条标注位置、类型、描述、修改建议）
- 亮点（列出做得好的地方）
- 伏笔执行检查表
- 修改优先级排序

使用 write_project_file 将审核报告写入 ${reviewPath}。`;
    }

    const output = await this.runAgent(systemPrompt, input, "medium");

    return {
      output,
      filesWritten: [reviewPath],
      success: true,
    };
  }

  private async findLatestChapter(): Promise<string | null> {
    const chapterFiles = await listFiles(
      path.join(this.projectDir, "chapters"),
      { recursive: true, extensions: [".md"] }
    );
    if (chapterFiles.length === 0) return null;
    const sorted = chapterFiles.sort();
    const latest = sorted[sorted.length - 1];
    return path.relative(this.projectDir, latest).replace(/\\/g, "/");
  }
}
