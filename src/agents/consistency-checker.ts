import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent.js";
import { createFullTools } from "../tools/index.js";
import {
  buildNarrativeWeaveSummary,
  buildArtDesignSummary,
  buildWorldQuickRef,
  buildPreviousChapterSummary,
} from "../utils/context-extractor.js";
import { listFiles, readFileSafe, relativePath } from "../utils/file.js";
import * as path from "path";
import type { Model } from "@earendil-works/pi-ai";

export class ConsistencyCheckerAgent extends FictiaAgentBase {
  protected stageName = "consistency" as const;
  protected agentName = "consistency-checker";

  constructor(projectDir: string, model: Model<any>) {
    super(projectDir, model, createFullTools(projectDir));
  }

  getInputFiles(): string[] {
    return [
      "art-design.md",
      "narrative-weave.md",
      "world/setting.md",
      "world/rules.md",
      "world/timeline.md",
      "chapters/**/*.md",
    ];
  }

  getOutputFiles(): string[] {
    return ["reviews/consistency-report.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();

    const chapterFiles = await listFiles(
      path.join(this.projectDir, "chapters"),
      { recursive: true, extensions: [".md"] }
    );
    const sortedChapterFiles = chapterFiles.sort();

    // Load compressed setting files (style-guide is already in system prompt)
    const artDesign = await this.readProjectFile("art-design.md");
    const narrativeWeave = await this.readProjectFile("narrative-weave.md");
    const worldSetting = await this.readProjectFile("world/setting.md");
    const worldRules = await this.readProjectFile("world/rules.md");
    const worldTimeline = await this.readProjectFile("world/timeline.md");
    const characterRegistry = await this.loadCharacterRegistry();

    const settingParts: string[] = [];
    if (artDesign) settingParts.push(`## art-design.md（概览）\n\n${buildArtDesignSummary(artDesign)}`);
    if (narrativeWeave) settingParts.push(`## narrative-weave.md（概览）\n\n${buildNarrativeWeaveSummary(narrativeWeave)}`);
    const worldRef = buildWorldQuickRef(worldSetting, worldRules);
    if (worldRef) settingParts.push(`## 世界观速查\n\n${worldRef}`);
    if (worldTimeline) settingParts.push(`## world/timeline.md\n\n${worldTimeline}`);
    settingParts.push(`## 角色总览\n\n${characterRegistry}`);
    const settings = settingParts.join("\n\n---\n\n");

    // Build chapter context: summaries for completed chapters, full text for the latest
    const chapterContents: string[] = [];
    const latestFile = sortedChapterFiles.length > 0 ? sortedChapterFiles[sortedChapterFiles.length - 1] : null;

    for (const f of sortedChapterFiles) {
      const content = await readFileSafe(f);
      if (!content) continue;
      const relPath = relativePath(this.projectDir, f).replace(/\\/g, "/");

      if (f === latestFile) {
        // Latest chapter: full text for current review
        chapterContents.push(`### ${relPath}（最新章节 - 全文）\n\n${content}`);
      } else {
        // Completed chapters: writing notes summary only
        const summary = buildPreviousChapterSummary(content);
        chapterContents.push(`### ${relPath}\n\n${summary}`);
      }
    }

    const scope = sortedChapterFiles.length > 0
      ? `ch01-ch${String(sortedChapterFiles.length).padStart(2, "0")}`
      : "无章节";

    let input: string;
    if (options?.userDirective) {
      const currentReport = await this.readProjectFile("reviews/consistency-report.md");
      input = `## 修改一致性报告

### 当前报告
${currentReport}

### 用户修改要求
${options.userDirective}

**修改策略选择：**
- 如果只是修改少量内容（调整某个问题描述、补充遗漏项、修正判断），请使用 \`edit_project_file\` 进行局部修改
- 如果需要重新进行全面一致性校验，请使用 \`write_project_file\` 全量重写

先使用 read_project_file 确认当前内容，然后选择最合适的修改方式。`;
    } else {
      input = `## 全局一致性校验

### 扫描范围
${scope}

### 设定概览
${settings}

如需查看某个角色的详细设定进行一致性校验，请使用 get_character 工具（默认返回压缩参考卡，传入 detail_level="full" 可获取完整文件）。
如需查看完整设定文件或某个已完成章节的全文，请使用 read_project_file。

### 章节内容
${chapterContents.join("\n\n---\n\n")}

请从以下维度进行全面一致性校验：
1. 设定一致性：世界观规则是否被违反（力量等级、术语、尺度、文化）
2. 人物一致性：角色性格、能力、外貌、关系是否前后一致
3. 时间线一致性：事件顺序、时间跨度、旅程时间是否合理
4. 伏笔回收：已埋伏笔是否按计划回收（参考 narrative-weave.md）
5. 支线连续性：支线是否按计划推进和收束
6. 风格漂移：文风是否在不知不觉中改变
7. 意象一致性：核心意象的使用是否连贯

输出报告应包含：
- 严重问题 / 一般问题 / 细节问题（三级分类，每条标注类型、位置、描述、修复方案）
- 时间线总览
- 伏笔追踪表（名称、埋设、强化、回收、状态、一致性）
- 支线追踪表（名称、起始、结束、状态、与主线交汇、一致性）
- 物品追踪表（名称、首次出现、当前状态、持有者、一致性）
- 角色状态追踪表（角色、位置、伤势、体力、精神）
- 设定漂移检查表（设定项、原始设定、实际出现、漂移程度、位置）
- 总体评价（A/B/C/D 评分）

使用 write_project_file 将一致性报告写入 reviews/consistency-report.md。`;
    }

    const output = await this.runAgent(systemPrompt, input, "medium");

    return {
      output,
      filesWritten: ["reviews/consistency-report.md"],
      success: true,
    };
  }
}
