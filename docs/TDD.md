# Fictia - Technical Design Document (TDD)

> AI Agent 驱动的全流程小说创作框架 - 技术设计文档

**版本**: 1.0.0
**日期**: 2026-05-20
**状态**: Draft
**依赖**: @earendil-works/pi-agent-core, @earendil-works/pi-ai, @earendil-works/pi-coding-agent

---

## 1. 架构概述

### 1.1 系统架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                         fictia CLI (入口)                            │
│                     src/cli/index.ts (Commander.js)                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    Orchestrator Layer                         │   │
│  │              src/core/orchestrator.ts                         │   │
│  │                                                               │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │   │
│  │  │ Pipeline  │  │  State   │  │  Update  │  │  Series  │    │   │
│  │  │ Manager  │  │ Tracker  │  │ Propagator│  │ Manager  │    │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              │                                       │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    Agent Layer                                │   │
│  │              src/agents/                                      │   │
│  │                                                               │   │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐   │   │
│  │  │ Genre  │ │ Arch   │ │ Style  │ │ Art    │ │ World  │   │   │
│  │  │Analyst │ │Designer│ │Designer│ │Director│ │Builder │   │   │
│  │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘   │   │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐   │   │
│  │  │Character│ │ Story  │ │Chapter │ │ Editor │ │Consist.│   │   │
│  │  │Designer│ │Designer│ │ Writer │ │Reviewer│ │Checker │   │   │
│  │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘   │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              │                                       │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    Infrastructure Layer                        │   │
│  │                                                               │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │   │
│  │  │  pi-ai   │  │ pi-agent │  │  File    │  │  Prompt  │    │   │
│  │  │ Provider │  │  -core   │  │  System  │  │ Template │    │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.2 核心设计决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 语言 | TypeScript | pi 框架为 TS 生态，直接复用 |
| 运行时 | Node.js 18+ | pi 框架要求 |
| CLI 框架 | Commander.js + ink (可选 TUI) | 轻量、成熟 |
| 文件格式 | MD (正文) + YAML (结构化数据) + JSON (配置) | 人类可读，AI 可写 |
| Agent 运行时 | pi-agent-core (Agent class) | 直接使用 pi 的 agent 运行时 |
| LLM 调用 | pi-ai | 统一多提供商支持 |
| 会话持久化 | SessionManager | 复用 pi 的会话管理 |
| 无数据库 | 文件系统即真相 | 用户需求 |

### 1.3 目录结构

```
fictia/
├── package.json
├── tsconfig.json
├── .pi/                          # pi 配置
│   ├── extensions/
│   └── settings.json
├── src/
│   ├── cli/                      # CLI 入口
│   │   ├── index.ts              # 主入口，命令注册
│   │   ├── commands/
│   │   │   ├── new.ts            # fictia new
│   │   │   ├── start.ts          # fictia start
│   │   │   ├── resume.ts         # fictia resume
│   │   │   ├── status.ts         # fictia status
│   │   │   ├── run.ts            # fictia run <stage>
│   │   │   ├── write.ts          # fictia write next|chXX
│   │   │   ├── review.ts         # fictia review chXX
│   │   │   ├── check.ts          # fictia check
│   │   │   ├── edit.ts           # fictia edit <target>
│   │   │   ├── redo.ts           # fictia redo <stage>
│   │   │   ├── confirm.ts        # fictia confirm
│   │   │   ├── export.ts         # fictia export
│   │   │   ├── config.ts         # fictia config
│   │   │   └── series.ts         # fictia series
│   │   └── prompts/              # 交互式提示
│   │       ├── new-project.ts
│   │       └── confirm.ts
│   │
│   ├── core/                     # 核心逻辑
│   │   ├── orchestrator.ts       # 编排器主逻辑
│   │   ├── pipeline.ts           # 流水线管理
│   │   ├── state-tracker.ts      # 项目状态追踪
│   │   ├── update-propagator.ts  # 增量更新传播
│   │   └── series-manager.ts     # 系列管理
│   │
│   ├── agents/                   # Agent 定义
│   │   ├── base-agent.ts         # Agent 基类
│   │   ├── genre-analyst.ts
│   │   ├── architect.ts
│   │   ├── style-designer.ts
│   │   ├── art-director.ts
│   │   ├── narrative-weaver.ts
│   │   ├── world-builder.ts
│   │   ├── character-designer.ts
│   │   ├── story-designer.ts
│   │   ├── chapter-writer.ts
│   │   ├── editor.ts
│   │   └── consistency-checker.ts
│   │
│   ├── prompts/                  # System Prompt 模板
│   │   ├── genre-analyst.md
│   │   ├── architect.md
│   │   ├── style-designer.md
│   │   ├── art-director.md
│   │   ├── narrative-weaver.md
│   │   ├── world-builder.md
│   │   ├── character-designer.md
│   │   ├── story-designer.md
│   │   ├── chapter-writer.md
│   │   ├── editor.md
│   │   └── consistency-checker.md
│   │
│   ├── tools/                    # 自定义 pi Tools
│   │   ├── project-reader.ts     # 读取项目文件
│   │   ├── project-writer.ts     # 写入项目文件
│   │   ├── style-validator.ts    # 风格校验
│   │   ├── consistency-scan.ts   # 一致性扫描
│   │   └── word-counter.ts       # 字数统计
│   │
│   ├── schemas/                  # 文件 Schema 验证
│   │   ├── project.ts            # project.yaml schema
│   │   ├── genre-analysis.ts
│   │   ├── blueprint.ts
│   │   ├── style-guide.ts
│   │   ├── narrative-weave.ts
│   │   ├── character.ts
│   │   ├── outline.ts
│   │   └── review.ts
│   │
│   ├── templates/                # 项目模板
│   │   ├── project.yaml.tmpl
│   │   ├── single-book/
│   │   └── series/
│   │
│   ├── config/                   # 配置管理
│   │   ├── defaults.ts           # 默认配置
│   │   ├── model-registry.ts     # 模型注册
│   │   └── agent-models.ts       # Agent-模型映射
│   │
│   └── utils/                    # 工具函数
│       ├── file.ts               # 文件操作
│       ├── yaml.ts               # YAML 解析
│       ├── markdown.ts           # Markdown 处理
│       ├── prompt-loader.ts      # Prompt 模板加载
│       └── logger.ts             # 日志
│
├── templates/                    # Prompt 模板（运行时加载）
│   └── agents/
│       ├── genre-analyst/
│       │   ├── system.md         # System Prompt
│       │   └── output-spec.md    # 输出规范
│       └── ...
│
└── test/
    ├── unit/
    ├── integration/
    └── fixtures/
```

---

## 2. Pi 框架集成

### 2.1 依赖关系

```json
{
  "dependencies": {
    "@earendil-works/pi-agent-core": "latest",
    "@earendil-works/pi-ai": "latest"
  }
}
```

**不直接依赖 `@earendil-works/pi-coding-agent`**，因为我们构建的是独立 CLI，只需要 agent-core 和 ai 层。pi-coding-agent 的 TUI、session 管理等功能我们会选择性地重新实现或适配。

### 2.2 Agent 会话创建

每个 Fictia Agent 在底层是一个 pi AgentSession。创建方式：

```typescript
// src/agents/base-agent.ts
import { Agent } from "@earendil-works/pi-agent-core";
import { getModel, type Model } from "@earendil-works/pi-ai";

interface FictiaAgentConfig {
  name: string;
  systemPrompt: string;
  tools: Tool[];
  model?: Model;
  thinkingLevel?: ThinkingLevel;
}

class FictiaAgent {
  private agent: Agent;
  private config: FictiaAgentConfig;

  constructor(config: FictiaAgentConfig) {
    this.config = config;
    this.agent = new Agent({
      systemPrompt: config.systemPrompt,
      tools: config.tools,
      model: config.model,
      thinkingLevel: config.thinkingLevel ?? "medium",
    });
  }

  async run(input: string): Promise<string> {
    // 发送输入，等待 agent 完成
    const response = await this.agent.run(input);
    return response;
  }

  async runWithConfirmation(
    input: string,
    onOutput: (text: string) => void,
    onConfirm: () => Promise<boolean>
  ): Promise<{ output: string; confirmed: boolean }> {
    const output = await this.run(input);
    onOutput(output);
    const confirmed = await onConfirm();
    return { output, confirmed };
  }
}
```

### 2.3 模型配置

利用 pi-ai 的多提供商支持，不同 Agent 可以使用不同模型：

```typescript
// src/config/agent-models.ts
import { getModel } from "@earendil-works/pi-ai";

interface AgentModelConfig {
  provider: string;
  modelId: string;
  thinkingLevel: ThinkingLevel;
}

// 默认模型映射（用户可通过 project.yaml 覆盖）
const DEFAULT_AGENT_MODELS: Record<string, AgentModelConfig> = {
  // 创意密集型 Agent 用高级模型
  "genre-analyst":    { provider: "anthropic", modelId: "claude-sonnet-4-6", thinkingLevel: "medium" },
  "architect":        { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  "style-designer":   { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  "art-director":     { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  "narrative-weaver": { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  "world-builder":    { provider: "anthropic", modelId: "claude-sonnet-4-6", thinkingLevel: "medium" },
  "character-designer": { provider: "anthropic", modelId: "claude-opus-4-5", thinkingLevel: "high" },
  "story-designer":   { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  "chapter-writer":   { provider: "anthropic", modelId: "claude-opus-4-5",   thinkingLevel: "high" },
  // 审核型 Agent 可用中档模型
  "editor":           { provider: "anthropic", modelId: "claude-sonnet-4-6", thinkingLevel: "medium" },
  "consistency-checker": { provider: "anthropic", modelId: "claude-sonnet-4-6", thinkingLevel: "medium" },
};

function resolveModel(agentName: string, projectConfig?: AgentModelConfig) {
  const config = projectConfig ?? DEFAULT_AGENT_MODELS[agentName];
  return getModel(config.provider, config.modelId);
}
```

---

## 3. 自定义 Tools 设计

### 3.1 Tool 概览

每个 Agent 配备一组自定义 Tools，用于读写项目文件。这些 Tools 是 Agent 与文件系统交互的唯一途径。

| Tool | 说明 | 使用者 |
|------|------|--------|
| `read_project_file` | 读取项目中的任意文件 | 所有 Agent |
| `write_project_file` | 写入/更新项目文件 | 所有 Agent |
| `list_project_files` | 列出项目文件结构 | 所有 Agent |
| `validate_style` | 校验文本是否符合 Style Guide | Chapter Writer, Editor |
| `count_words` | 统计中文字数 | Chapter Writer, Architect |
| `scan_consistency` | 扫描一致性问题 | Consistency Checker |
| `get_character` | 获取指定角色的完整设定 | Chapter Writer, Story Designer |
| `get_chapter_context` | 获取章节写作所需的全部上下文 | Chapter Writer |
| `get_previous_chapter` | 获取前一章正文（保持连续性） | Chapter Writer |

### 3.2 核心 Tool 实现

```typescript
// src/tools/project-reader.ts
import { Type } from "typebox";
import { defineTool } from "@earendil-works/pi-agent-core";
import * as fs from "fs/promises";
import * as path from "path";
import * as yaml from "js-yaml";

export function createProjectReaderTool(projectDir: string) {
  return defineTool({
    name: "read_project_file",
    label: "Read Project File",
    description: "读取项目中的文件。支持 .md, .yaml, .json 格式。返回文件内容。",
    parameters: Type.Object({
      file_path: Type.String({
        description: "相对于项目根目录的文件路径，如 'style-guide.md', 'characters/protagonist.md'"
      }),
    }),
    execute: async (_toolCallId, params) => {
      const fullPath = path.join(projectDir, params.file_path);
      try {
        const content = await fs.readFile(fullPath, "utf-8");
        return {
          content: [{ type: "text", text: content }],
          details: { path: params.file_path, size: content.length },
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `文件不存在: ${params.file_path}` }],
          details: { error: true },
          isError: true,
        };
      }
    },
  });
}

// src/tools/project-writer.ts
export function createProjectWriterTool(projectDir: string) {
  return defineTool({
    name: "write_project_file",
    label: "Write Project File",
    description: "将内容写入项目文件。自动创建不存在的目录。写入后自动触发 schema 验证。",
    parameters: Type.Object({
      file_path: Type.String({
        description: "相对于项目根目录的文件路径"
      }),
      content: Type.String({
        description: "要写入的文件内容"
      }),
      format: Type.Optional(Type.Union(
        [Type.Literal("md"), Type.Literal("yaml"), Type.Literal("json")],
        { description: "文件格式，默认根据扩展名推断" }
      )),
    }),
    execute: async (_toolCallId, params) => {
      const fullPath = path.join(projectDir, params.file_path);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, params.content, "utf-8");
      return {
        content: [{ type: "text", text: `已写入: ${params.file_path} (${params.content.length} 字符)` }],
        details: { path: params.file_path, written: true },
      };
    },
  });
}

// src/tools/get-chapter-context.ts
export function createGetChapterContextTool(projectDir: string) {
  return defineTool({
    name: "get_chapter_context",
    label: "Get Chapter Context",
    description: "获取写作指定章节所需的全部上下文：章节大纲、出场角色设定、风格指南、前一章正文、世界观相关部分。",
    parameters: Type.Object({
      chapter_number: Type.Number({ description: "章节编号" }),
    }),
    execute: async (_toolCallId, params) => {
      const chapterNum = String(params.chapter_number).padStart(2, "0");
      
      // 并行读取所有相关文件
      const files = [
        `outline/chapters/ch${chapterNum}.md`,
        "style-guide.md",
        "art-design.md",
      ];
      
      // 读取章节大纲
      const outline = await readFileSafe(projectDir, files[0]);
      
      // 从大纲中提取出场角色
      const characters = extractCharactersFromOutline(outline);
      
      // 读取相关角色文件
      const characterFiles = characters.map(c => `characters/${c}.md`);
      
      // 读取前一章
      const prevChapter = params.chapter_number > 1
        ? await readFileSafe(projectDir, `chapters/act-*/ch${String(params.chapter_number - 1).padStart(2, "0")}.md`)
        : null;
      
      // 组装上下文
      const context = {
        outline,
        styleGuide: await readFileSafe(projectDir, "style-guide.md"),
        artDesign: await readFileSafe(projectDir, "art-design.md"),
        worldSetting: await readFileSafe(projectDir, "world/setting.md"),
        characters: Object.fromEntries(
          await Promise.all(
            characterFiles.map(async f => [f, await readFileSafe(projectDir, f)])
          )
        ),
        previousChapter: prevChapter,
      };
      
      return {
        content: [{ type: "text", text: JSON.stringify(context, null, 2) }],
        details: { chapter: params.chapter_number, filesLoaded: files.length + characterFiles.length },
      };
    },
  });
}
```

---

## 4. Agent 实现规范

### 4.1 Agent 基类

```typescript
// src/agents/base-agent.ts
import { Agent } from "@earendil-works/pi-agent-core";
import type { Tool } from "@earendil-works/pi-agent-core";
import type { Model } from "@earendil-works/pi-ai";
import { loadPromptTemplate } from "../utils/prompt-loader";

export type StageName =
  | "genre_analysis"
  | "architecture"
  | "style"
  | "art_design"
  | "narrative_weave"
  | "world"
  | "characters"
  | "story"
  | "chapters"
  | "editor"
  | "consistency";

export interface AgentRunResult {
  output: string;
  filesWritten: string[];
  success: boolean;
  error?: string;
}

export interface AgentRunOptions {
  /** 用户的额外指令或修改要求 */
  userDirective?: string;
  /** 是否为重新运行（触发时会提示 agent 这是 redo） */
  isRedo?: boolean;
  /** 增量修改模式：指定要修改的范围 */
  incrementalTarget?: string;
}

export abstract class FictiaAgentBase {
  protected abstract stageName: StageName;
  protected abstract agentName: string;
  protected projectDir: string;
  protected model: Model;
  protected tools: Tool[];

  constructor(projectDir: string, model: Model, tools: Tool[]) {
    this.projectDir = projectDir;
    this.model = model;
    this.tools = tools;
  }

  /** 构建 system prompt：基础 prompt + style guide 锚定 + 项目上下文 */
  protected async buildSystemPrompt(): Promise<string> {
    const basePrompt = await loadPromptTemplate(this.agentName);
    const styleGuide = await this.readStyleGuide();
    
    // 风格锚定：将 style-guide 注入每个 agent 的 system prompt
    const styleAnchor = styleGuide
      ? `\n\n## 风格锚定 (必须严格遵守)\n\n${styleGuide}\n`
      : "";
    
    return `${basePrompt}${styleAnchor}`;
  }

  /** 读取 style-guide.md 作为锚定 */
  private async readStyleGuide(): Promise<string | null> {
    try {
      const fs = await import("fs/promises");
      const path = await import("path");
      const content = await fs.readFile(
        path.join(this.projectDir, "style-guide.md"),
        "utf-8"
      );
      return content;
    } catch {
      return null; // style-guide 尚未创建
    }
  }

  /** 执行 agent */
  abstract run(options?: AgentRunOptions): Promise<AgentRunResult>;

  /** 获取阶段的输入文件列表（用于增量更新传播） */
  abstract getInputFiles(): string[];

  /** 获取阶段的输出文件列表 */
  abstract getOutputFiles(): string[];
}
```

### 4.2 具体 Agent 实现示例

#### Style Designer Agent

```typescript
// src/agents/style-designer.ts
import { Agent } from "@earendil-works/pi-agent-core";
import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions, type StageName } from "./base-agent";

export class StyleDesignerAgent extends FictiaAgentBase {
  protected stageName: StageName = "style";
  protected agentName = "style-designer";

  getInputFiles(): string[] {
    return ["genre-analysis.md", "blueprint.md"];
  }

  getOutputFiles(): string[] {
    return ["style-guide.md"];
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    
    const agent = new Agent({
      systemPrompt,
      tools: this.tools,
      model: this.model,
      thinkingLevel: "high",
    });

    // 构建输入：读取前置产出
    const genreAnalysis = await this.readProjectFile("genre-analysis.md");
    const blueprint = await this.readProjectFile("blueprint.md");
    
    let input: string;
    if (options?.isRedo) {
      const currentStyleGuide = await this.readProjectFile("style-guide.md");
      input = `## 重新设计风格

### 当前风格指南（需要改进）
${currentStyleGuide}

### 用户修改要求
${options.userDirective ?? "无特定要求，请根据题材分析和架构重新审视风格设计"}

### 题材分析
${genreAnalysis}

### 架构设计
${blueprint}

请重新设计风格指南，输出完整的 style-guide.md 内容。`;
    } else if (options?.incrementalTarget) {
      const currentStyleGuide = await this.readProjectFile("style-guide.md");
      input = `## 增量修改风格

### 当前风格指南
${currentStyleGuide}

### 用户要求修改的部分
${options.userDirective}

请只修改用户指定的部分，保持其他内容不变。输出完整的 style-guide.md。`;
    } else {
      input = `## 设计小说风格

### 题材分析
${genreAnalysis}

### 架构设计
${blueprint}

请基于以上信息，设计完整的小说风格指南。包括：
1. 叙事视角
2. 语言风格（基调、句式、对话风格）
3. 文学手法偏好
4. 节奏规范
5. 参考风格（附示例段落）

输出为 style-guide.md 文件。`;
    }

    const output = await agent.run(input);
    
    // 写入文件
    await this.writeProjectFile("style-guide.md", output);
    
    return {
      output,
      filesWritten: ["style-guide.md"],
      success: true,
    };
  }
}
```

#### Chapter Writer Agent

```typescript
// src/agents/chapter-writer.ts
import { Agent } from "@earendil-works/pi-agent-core";
import { FictiaAgentBase, type AgentRunResult, type AgentRunOptions } from "./base-agent";

export class ChapterWriterAgent extends FictiaAgentBase {
  protected stageName = "chapters" as const;
  protected agentName = "chapter-writer";

  getInputFiles(): string[] {
    return [
      "style-guide.md",
      "art-design.md",
      "blueprint.md",
      "world/setting.md",
      "world/rules.md",
      "characters/*.md",
      "outline/chapters/*.md",
    ];
  }

  getOutputFiles(): string[] {
    return ["chapters/**/*.md"];
  }

  async writeChapter(
    chapterNumber: number,
    options?: AgentRunOptions
  ): Promise<AgentRunResult> {
    const systemPrompt = await this.buildSystemPrompt();
    
    // 加载所有相关工具
    const tools = [
      ...this.tools,
      createGetChapterContextTool(this.projectDir),
      createProjectReaderTool(this.projectDir),
      createProjectWriterTool(this.projectDir),
      createWordCounterTool(),
      createValidateStyleTool(this.projectDir),
    ];

    const agent = new Agent({
      systemPrompt,
      tools,
      model: this.model,
      thinkingLevel: "high",
    });

    const chapterNum = String(chapterNumber).padStart(2, "0");
    
    let input: string;
    if (options?.incrementalTarget) {
      // 增量修改模式
      const currentChapter = await this.readChapterFile(chapterNumber);
      input = `## 修改第 ${chapterNumber} 章

### 当前章节正文
${currentChapter}

### 用户修改要求
${options.userDirective}

请根据要求修改章节内容。只修改用户指定的部分，保持其他内容不变。
输出完整的修改后章节内容。`;
    } else {
      // 写新章节
      input = `## 写作第 ${chapterNumber} 章

请使用 get_chapter_context 工具获取本章的完整上下文，然后按照以下要求写作：

1. 严格遵循 style-guide.md 的所有规范
2. 按照 outline/chapters/ch${chapterNum}.md 的大纲展开
3. 人物对话必须符合角色设定
4. 运用 art-design.md 中规划的叙事技巧
5. 章节字数目标：3000 字（允许 ±10% 浮动）
6. 使用 count_words 工具确认字数

写完后使用 write_project_file 将正文写入 chapters/act-X/ch${chapterNum}.md。`;
    }

    const output = await agent.run(input);
    
    return {
      output,
      filesWritten: [`chapters/act-*/ch${chapterNum}.md`],
      success: true,
    };
  }

  async run(options?: AgentRunOptions): Promise<AgentRunResult> {
    // 默认写下一章
    const nextChapter = await this.findNextChapter();
    return this.writeChapter(nextChapter, options);
  }

  private async findNextChapter(): Promise<number> {
    // 扫描 chapters/ 目录，找到下一个需要写的章节
    // ...
    return 1; // placeholder
  }

  private async readChapterFile(chapterNumber: number): Promise<string> {
    // 读取已有章节
    // ...
    return "";
  }
}
```

---

## 5. 流水线编排

### 5.1 Pipeline 定义

```typescript
// src/core/pipeline.ts
import type { StageName, FictiaAgentBase } from "../agents/base-agent";

export interface PipelineStage {
  name: StageName;
  label: string;                    // 中文显示名
  agent: FictiaAgentBase;
  dependsOn: StageName[];           // 前置依赖
  autoTrigger?: boolean;            // 是否自动触发（如 editor）
  canRunIncremental: boolean;       // 是否支持增量运行
}

export const PIPELINE: PipelineStage[] = [
  {
    name: "genre_analysis",
    label: "题材分析",
    agent: null!, // 在运行时注入
    dependsOn: [],
    canRunIncremental: false,
  },
  {
    name: "architecture",
    label: "架构设计",
    agent: null!,
    dependsOn: ["genre_analysis"],
    canRunIncremental: false,
  },
  {
    name: "style",
    label: "风格设计",
    agent: null!,
    dependsOn: ["genre_analysis", "architecture"],
    canRunIncremental: false,
  },
  {
    name: "art_design",
    label: "艺术设计",
    agent: null!,
    dependsOn: ["genre_analysis", "architecture", "style"],
    canRunIncremental: false,
  },
  {
    name: "narrative_weave",
    label: "叙事编织",
    agent: null!,
    dependsOn: ["genre_analysis", "architecture", "art_design", "style"],
    canRunIncremental: false,
  },
  {
    name: "world",
    label: "世界观构建",
    agent: null!,
    dependsOn: ["genre_analysis", "architecture", "art_design", "narrative_weave"],
    canRunIncremental: true,
  },
  {
    name: "characters",
    label: "人物设计",
    agent: null!,
    dependsOn: ["world", "architecture", "style", "art_design", "narrative_weave"],
    canRunIncremental: true,
  },
  {
    name: "story",
    label: "故事设计",
    agent: null!,
    dependsOn: ["architecture", "art_design", "narrative_weave", "world", "characters"],
    canRunIncremental: true,
  },
  {
    name: "chapters",
    label: "章节写作",
    agent: null!,
    dependsOn: ["style", "art_design", "narrative_weave", "world", "characters", "story"],
    canRunIncremental: true,
  },
  {
    name: "editor",
    label: "编辑审核",
    agent: null!,
    dependsOn: ["chapters", "style"],
    autoTrigger: true,              // 每章写完自动触发
    canRunIncremental: true,
  },
  {
    name: "consistency",
    label: "一致性校验",
    agent: null!,
    dependsOn: ["chapters"],
    canRunIncremental: true,
  },
];
```

### 5.2 Orchestrator 实现

```typescript
// src/core/orchestrator.ts
import { EventEmitter } from "events";
import type { PipelineStage, StageName } from "./pipeline";
import type { AgentRunResult } from "../agents/base-agent";
import { StateTracker, type StageState } from "./state-tracker";
import { UpdatePropagator } from "./update-propagator";

export interface OrchestratorEvents {
  "stage:start": (stage: StageName) => void;
  "stage:output": (stage: StageName, output: string) => void;
  "stage:confirm-needed": (stage: StageName, output: string) => void;
  "stage:confirmed": (stage: StageName) => void;
  "stage:failed": (stage: StageName, error: string) => void;
  "pipeline:complete": () => void;
  "update:propagation": (affected: StageName[]) => void;
}

export class Orchestrator extends EventEmitter {
  private pipeline: PipelineStage[];
  private stateTracker: StateTracker;
  private updatePropagator: UpdatePropagator;
  private projectDir: string;

  constructor(projectDir: string) {
    super();
    this.projectDir = projectDir;
    this.stateTracker = new StateTracker(projectDir);
    this.updatePropagator = new UpdatePropagator(this.stateTracker);
    this.pipeline = []; // 初始化时注入 agent 实例
  }

  /** 启动流水线：从第一个未完成的阶段开始 */
  async start(): Promise<void> {
    const nextStage = this.findNextPendingStage();
    if (!nextStage) {
      this.emit("pipeline:complete");
      return;
    }
    await this.runStage(nextStage.name);
  }

  /** 运行指定阶段 */
  async runStage(stageName: StageName, options?: { redo?: boolean; directive?: string }): Promise<void> {
    const stage = this.getStage(stageName);
    
    // 检查依赖是否满足
    const unmetDeps = this.checkDependencies(stage);
    if (unmetDeps.length > 0) {
      throw new Error(`阶段 "${stage.label}" 的前置依赖未满足: ${unmetDeps.join(", ")}`);
    }

    this.emit("stage:start", stageName);
    this.stateTracker.updateState(stageName, { status: "in_progress" });

    try {
      const result = await stage.agent.run({
        isRedo: options?.redo,
        userDirective: options?.directive,
      });

      this.emit("stage:output", stageName, result.output);
      this.emit("stage:confirm-needed", stageName, result.output);
      
      // 等待用户确认（由 CLI 层处理）
      // 确认后调用 confirmStage()
    } catch (error) {
      this.stateTracker.updateState(stageName, { status: "failed" });
      this.emit("stage:failed", stageName, String(error));
    }
  }

  /** 用户确认当前阶段 */
  async confirmStage(stageName: StageName): Promise<void> {
    this.stateTracker.updateState(stageName, {
      status: "confirmed",
      confirmedAt: new Date().toISOString(),
    });
    this.emit("stage:confirmed", stageName);

    // 自动进入下一阶段
    await this.start();
  }

  /** 修改某个阶段的产出后，传播更新 */
  async onStageModified(stageName: StageName, directive: string): Promise<void> {
    const affectedStages = this.updatePropagator.getAffectedStages(stageName);
    
    if (affectedStages.length > 0) {
      this.emit("update:propagation", affectedStages);
      
      // 将受影响的阶段标记为 "needs_update"
      for (const affected of affectedStages) {
        this.stateTracker.updateState(affected, {
          status: "needs_update",
          reason: `上游阶段 "${stageName}" 已修改`,
        });
      }
    }
  }

  /** 检查依赖 */
  private checkDependencies(stage: PipelineStage): StageName[] {
    return stage.dependsOn.filter(dep => {
      const state = this.stateTracker.getState(dep);
      return state.status !== "confirmed";
    });
  }

  /** 找到下一个待处理的阶段 */
  private findNextPendingStage(): PipelineStage | null {
    return this.pipeline.find(s => {
      const state = this.stateTracker.getState(s.name);
      return state.status === "not_started" || state.status === "needs_update";
    }) ?? null;
  }

  private getStage(name: StageName): PipelineStage {
    const stage = this.pipeline.find(s => s.name === name);
    if (!stage) throw new Error(`未知阶段: ${name}`);
    return stage;
  }
}
```

### 5.3 状态追踪

```typescript
// src/core/state-tracker.ts
import * as fs from "fs/promises";
import * as path from "path";
import * as yaml from "js-yaml";

export type StageStatus = 
  | "not_started"
  | "in_progress"
  | "pending_confirm"
  | "confirmed"
  | "needs_update"
  | "failed";

export interface StageState {
  status: StageStatus;
  confirmedAt?: string;
  reason?: string;
  outputFiles?: string[];
}

export interface ProjectState {
  pipeline: Record<string, StageState>;
  chapters: {
    total: number;
    written: number;
    confirmed: number;
  };
}

export class StateTracker {
  private projectDir: string;
  private state: ProjectState;

  constructor(projectDir: string) {
    this.projectDir = projectDir;
    this.state = { pipeline: {}, chapters: { total: 0, written: 0, confirmed: 0 } };
  }

  async load(): Promise<void> {
    try {
      const content = await fs.readFile(
        path.join(this.projectDir, "project.yaml"),
        "utf-8"
      );
      const project = yaml.load(content) as any;
      this.state.pipeline = project.pipeline ?? {};
      this.state.chapters = project.chapters ?? { total: 0, written: 0, confirmed: 0 };
    } catch {
      // 项目文件不存在，使用默认状态
    }
  }

  getState(stageName: string): StageState {
    return this.state.pipeline[stageName] ?? { status: "not_started" };
  }

  async updateState(stageName: string, update: Partial<StageState>): Promise<void> {
    this.state.pipeline[stageName] = {
      ...this.state.pipeline[stageName],
      ...update,
    };
    await this.save();
  }

  private async save(): Promise<void> {
    const projectPath = path.join(this.projectDir, "project.yaml");
    const content = await fs.readFile(projectPath, "utf-8");
    const project = yaml.load(content) as any;
    project.pipeline = this.state.pipeline;
    project.last_modified = new Date().toISOString();
    await fs.writeFile(projectPath, yaml.dump(project), "utf-8");
  }
}
```

### 5.4 增量更新传播

```typescript
// src/core/update-propagator.ts
import type { StageName } from "../agents/base-agent";
import type { StateTracker } from "./state-tracker";

// 传播规则矩阵：当 key 阶段被修改时，value 阶段需要重新处理
const PROPAGATION_RULES: Record<StageName, StageName[]> = {
  genre_analysis:   ["architecture", "style", "art_design", "narrative_weave", "world", "characters", "story", "chapters"],
  architecture:     ["narrative_weave", "story", "chapters"],
  style:            ["chapters", "editor"],
  art_design:       ["narrative_weave", "characters", "story", "chapters"],
  narrative_weave:  ["characters", "story", "chapters"],
  world:            ["characters", "story", "chapters"],
  characters:       ["story", "chapters"],
  story:            ["chapters"],
  chapters:         ["consistency"],
  editor:           [],
  consistency:      [],
};

export class UpdatePropagator {
  private stateTracker: StateTracker;

  constructor(stateTracker: StateTracker) {
    this.stateTracker = stateTracker;
  }

  /** 获取当某个阶段被修改后，需要重新处理的所有下游阶段 */
  getAffectedStages(modifiedStage: StageName): StageName[] {
    const affected = new Set<StageName>();
    const queue: StageName[] = [modifiedStage];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const downstream = PROPAGATION_RULES[current] ?? [];
      
      for (const stage of downstream) {
        if (!affected.has(stage)) {
          // 只传播到已确认的阶段（未开始的阶段不需要标记为 needs_update）
          const state = this.stateTracker.getState(stage);
          if (state.status === "confirmed" || state.status === "needs_update") {
            affected.add(stage);
            queue.push(stage); // 继续传播
          }
        }
      }
    }

    return Array.from(affected);
  }
}
```

---

## 6. System Prompt 设计规范

### 6.1 Prompt 结构模板

每个 Agent 的 System Prompt 遵循统一结构：

```markdown
# 角色定义
你是 Fictia 的 [Agent 名称]，负责 [职责描述]。

# 核心原则
1. 你的所有产出必须严格遵循 style-guide.md 中定义的风格规范
2. 产出必须与已有的设定文件保持一致
3. 使用中文输出
4. 使用指定的文件格式和结构

# 专业能力
[该 Agent 的专业领域知识和写作指导]

# 输入说明
你会收到以下输入文件：
- [文件1]：[说明]
- [文件2]：[说明]

# 输出规范
你必须产出以下文件：
- [文件名]：[格式和结构要求]

## 输出格式模板
[具体的 YAML/MD 结构]

# 工具使用
- 使用 read_project_file 读取项目文件
- 使用 write_project_file 写入产出
- 使用 [其他专用工具] ...

# 约束
- 不要自行发明未在设定文件中定义的设定
- 不要修改不属于你职责范围的文件
- [其他约束]
```

### 6.2 风格锚定注入机制

`base-agent.ts` 中的 `buildSystemPrompt()` 方法自动将 `style-guide.md` 注入每个 Agent 的 System Prompt。注入位置在"核心原则"之后、"专业能力"之前，确保 Agent 在理解自身职责之前先理解风格约束。

```typescript
protected async buildSystemPrompt(): Promise<string> {
  const basePrompt = await loadPromptTemplate(this.agentName);
  const styleGuide = await this.readStyleGuide();
  
  // 在 prompt 的 "核心原则" 部分之后注入风格锚定
  if (styleGuide) {
    return basePrompt.replace(
      "# 专业能力",
      `# 风格锚定 (所有产出必须严格遵守)\n\n${styleGuide}\n\n# 专业能力`
    );
  }
  
  return basePrompt;
}
```

---

## 7. 文件 Schema 验证

### 7.1 验证策略

每个 Agent 产出的文件都有对应的 TypeBox Schema，在写入时自动验证。

```typescript
// src/schemas/style-guide.ts
import { Type, type Static } from "typebox";

export const StyleGuideSchema = Type.Object({
  narrative_perspective: Type.Object({
    primary: Type.String({ description: "主叙事视角" }),
    secondary: Type.Optional(Type.Array(Type.String())),
  }),
  language_style: Type.Object({
    tone: Type.String(),
    sentence_preference: Type.String(),
    dialogue_style: Type.String(),
  }),
  literary_techniques: Type.Object({
    allowed: Type.Array(Type.String()),
    restricted: Type.Array(Type.String()),
    forbidden: Type.Array(Type.String()),
  }),
  pacing: Type.Object({
    battle_scenes: Type.String(),
    daily_scenes: Type.String(),
    turning_points: Type.String(),
  }),
  reference_styles: Type.Optional(Type.Array(Type.Object({
    author: Type.String(),
    aspect: Type.String(),
    example: Type.String(),
  }))),
});

export type StyleGuide = Static<typeof StyleGuideSchema>;
```

### 7.2 MD 文件中的 YAML Front Matter

MD 格式的产出文件使用 YAML Front Matter 携带结构化数据，正文为自由格式：

```markdown
---
narrative_perspective:
  primary: "第三人称有限视角（跟随主角）"
language_style:
  tone: "热血、爽快、偶尔深沉"
  sentence_preference: "短句为主"
  dialogue_style: "简洁有力"
---

# Style Guide

## 语言风格
热血、爽快的基调...
```

---

## 8. 系列小说实现

### 8.1 系列管理器

```typescript
// src/core/series-manager.ts
import * as fs from "fs/promises";
import * as path from "path";
import * as yaml from "js-yaml";

export interface SeriesConfig {
  name: string;
  created: string;
  books: BookEntry[];
  shared_resources: {
    world: string;      // "world/" 相对于系列根目录
    characters: string;  // "characters/"
    cross_book: string;  // "cross-book/"
  };
}

export interface BookEntry {
  id: string;
  name: string;
  directory: string;
  status: "not_started" | "in_progress" | "completed";
}

export class SeriesManager {
  private seriesDir: string;

  constructor(seriesDir: string) {
    this.seriesDir = seriesDir;
  }

  async createSeries(name: string): Promise<void> {
    const seriesConfig: SeriesConfig = {
      name,
      created: new Date().toISOString(),
      books: [],
      shared_resources: {
        world: "world/",
        characters: "characters/",
        cross_book: "cross-book/",
      },
    };

    // 创建系列目录结构
    await fs.mkdir(path.join(this.seriesDir, "world"), { recursive: true });
    await fs.mkdir(path.join(this.seriesDir, "characters", "supporting"), { recursive: true });
    await fs.mkdir(path.join(this.seriesDir, "cross-book"), { recursive: true });
    await fs.mkdir(path.join(this.seriesDir, "books"), { recursive: true });

    // 写入系列配置
    await fs.writeFile(
      path.join(this.seriesDir, "series.yaml"),
      yaml.dump(seriesConfig),
      "utf-8"
    );
  }

  async addBook(bookName: string): Promise<string> {
    const config = await this.loadConfig();
    const bookId = `book-${String(config.books.length + 1).padStart(2, "0")}`;
    const bookDir = path.join(this.seriesDir, "books", `${bookId}-${slugify(bookName)}`);

    // 创建书籍目录（使用单本小说的模板）
    await this.createBookSkeleton(bookDir, bookId, bookName);

    // 更新系列配置
    config.books.push({
      id: bookId,
      name: bookName,
      directory: path.relative(this.seriesDir, bookDir),
      status: "not_started",
    });

    await this.saveConfig(config);
    return bookDir;
  }

  /** 获取系列共享的上下文（供 book-level agent 读取） */
  async getSharedContext(): Promise<{
    world: string;
    characters: string;
    crossBook: string;
  }> {
    const worldFiles = await this.readDirFiles(path.join(this.seriesDir, "world"));
    const characterFiles = await this.readDirFiles(path.join(this.seriesDir, "characters"));
    const crossBookFiles = await this.readDirFiles(path.join(this.seriesDir, "cross-book"));

    return {
      world: worldFiles,
      characters: characterFiles,
      crossBook: crossBookFiles,
    };
  }

  private async loadConfig(): Promise<SeriesConfig> {
    const content = await fs.readFile(
      path.join(this.seriesDir, "series.yaml"),
      "utf-8"
    );
    return yaml.load(content) as SeriesConfig;
  }

  private async saveConfig(config: SeriesConfig): Promise<void> {
    await fs.writeFile(
      path.join(this.seriesDir, "series.yaml"),
      yaml.dump(config),
      "utf-8"
    );
  }

  private async createBookSkeleton(bookDir: string, bookId: string, bookName: string): Promise<void> {
    // 创建单本书的目录结构
    const dirs = [
      "world", "characters/supporting", "outline/chapters",
      "chapters/act-1", "chapters/act-2", "chapters/act-3", "reviews",
    ];
    for (const dir of dirs) {
      await fs.mkdir(path.join(bookDir, dir), { recursive: true });
    }

    // 写入 project.yaml
    const projectYaml = `name: "${bookName}"
series_id: "${bookId}"
created: "${new Date().toISOString()}"
last_modified: "${new Date().toISOString()}"
version: 1
pipeline: {}
chapters:
  total: 0
  written: 0
  confirmed: 0
`;
    await fs.writeFile(path.join(bookDir, "project.yaml"), projectYaml, "utf-8");
  }

  private async readDirFiles(dirPath: string): Promise<string> {
    // 递归读取目录下所有文件内容
    // ...
    return "";
  }
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "");
}
```

---

## 9. CLI 交互设计

### 9.1 交互式确认流程

每个 Agent 产出后，CLI 展示产出并等待用户操作：

```
┌─ 风格设计 - 产出预览 ─────────────────────────────────────┐
│                                                            │
│  📄 style-guide.md                                        │
│                                                            │
│  ## 叙事视角                                               │
│  主视角：第三人称有限视角（跟随主角）                          │
│                                                            │
│  ## 语言风格                                               │
│  基调：热血、爽快、偶尔深沉                                  │
│  句式偏好：短句为主，战斗场景用碎片化句式                      │
│                                                            │
│  ... (更多内容)                                             │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  [Y] 确认并继续   [E] 修改   [R] 重新生成   [V] 查看完整文件 │
│                                                            │
└────────────────────────────────────────────────────────────┘

请选择: _
```

### 9.2 进度展示

```
┌─ Fictia - 星辰坠落 ──────────────────────────────────────┐
│                                                           │
│  流水线进度:                                               │
│  ✅ ① 题材分析     ✅ ② 架构设计    ✅ ③ 风格设计          │
│  ✅ ④ 艺术设计     ✅ ⑤ 世界观      🔄 ⑥ 人物设计 (进行中) │
│  ⬜ ⑦ 故事设计     ⬜ ⑧ 章节写作    ⬜ ⑨ 编辑审核          │
│  ⬜ ⑩ 一致性校验                                          │
│                                                           │
│  章节进度: 0/20                                           │
│  总字数: 0                                                │
│  当前阶段: 人物设计                                        │
│  当前模型: claude-opus-4-5                                │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

## 10. 错误处理与恢复

### 10.1 错误类型

| 错误类型 | 处理策略 |
|----------|----------|
| LLM API 超时 | 自动重试 3 次，指数退避 |
| LLM API 限流 | 等待后重试，提示用户 |
| 文件写入失败 | 回滚到写入前状态，提示用户 |
| Schema 验证失败 | 将错误反馈给 Agent，要求修正后重试 |
| Agent 产出不符合规范 | 将规范作为反馈发给 Agent，要求重新产出 |
| 用户中断 (Ctrl+C) | 保存当前状态，下次 resume 恢复 |

### 10.2 恢复机制

```typescript
// Orchestrator 中的恢复逻辑
async resume(): Promise<void> {
  await this.stateTracker.load();
  
  // 找到最后一个 in_progress 的阶段
  const lastInProgress = this.findLastInProgressStage();
  if (lastInProgress) {
    console.log(`恢复阶段: ${lastInProgress.label}`);
    await this.runStage(lastInProgress.name, { redo: true });
    return;
  }

  // 找到第一个 needs_update 的阶段
  const needsUpdate = this.findFirstNeedsUpdate();
  if (needsUpdate) {
    console.log(`阶段 "${needsUpdate.label}" 需要更新（上游已修改）`);
    await this.runStage(needsUpdate.name, { redo: true });
    return;
  }

  // 找到下一个未开始的阶段
  await this.start();
}
```

---

## 11. 测试策略

### 11.1 测试层次

| 层次 | 范围 | 工具 |
|------|------|------|
| 单元测试 | Agent 逻辑、Schema 验证、工具函数 | Vitest |
| 集成测试 | Agent 与 pi-agent-core 的交互 | Vitest + faux provider |
| 端到端测试 | 完整流水线 | 手动测试 + snapshot |

### 11.2 Faux Provider 测试

使用 pi 的 faux provider 进行测试，不调用真实 LLM API：

```typescript
// test/integration/pipeline.test.ts
import { describe, it, expect } from "vitest";

describe("Pipeline", () => {
  it("should run genre analysis stage", async () => {
    const fauxProvider = createFauxProvider({
      responses: {
        "genre_analysis": "## 题材分析\n\n题材：玄幻...",
      },
    });
    
    const orchestrator = new Orchestrator(testProjectDir, fauxProvider);
    await orchestrator.runStage("genre_analysis");
    
    const output = await readFile(path.join(testProjectDir, "genre-analysis.md"));
    expect(output).toContain("玄幻");
  });
});
```

---

## 12. 性能优化

### 12.1 上下文窗口管理

长篇小说的设定文件可能超出 LLM 的上下文窗口。优化策略：

1. **分层加载**：Chapter Writer 只加载当前章节需要的角色和世界设定，不加载全部
2. **摘要压缩**：前置阶段的产出在传给后续阶段时，可以先压缩为摘要
3. **增量传递**：修改模式下只传递修改部分和相关上下文

### 12.2 并发控制

- 同一时间只运行一个 Agent（避免资源竞争）
- 文件读取操作可以并发
- 一致性校验可以分批扫描

### 12.3 Token 使用优化

```typescript
// src/config/agent-models.ts
// 不同 Agent 的 token 预算
const TOKEN_BUDGETS: Record<string, { maxInput: number; maxOutput: number }> = {
  "genre-analyst":     { maxInput: 4000,  maxOutput: 3000 },
  "architect":         { maxInput: 8000,  maxOutput: 5000 },
  "style-designer":    { maxInput: 6000,  maxOutput: 4000 },
  "art-director":      { maxInput: 8000,  maxOutput: 5000 },
  "narrative-weaver":  { maxInput: 10000, maxOutput: 8000 },
  "world-builder":     { maxInput: 10000, maxOutput: 8000 },
  "character-designer": { maxInput: 12000, maxOutput: 8000 },
  "story-designer":    { maxInput: 15000, maxOutput: 10000 },
  "chapter-writer":    { maxInput: 20000, maxOutput: 8000 },
  "editor":            { maxInput: 10000, maxOutput: 3000 },
  "consistency-checker": { maxInput: 30000, maxOutput: 5000 },
};
```

---

## 13. 实现路线图

### Phase 1: 基础框架 (Week 1-2)

- [ ] 项目脚手架（package.json, tsconfig, 目录结构）
- [ ] CLI 入口和基础命令（new, init, status）
- [ ] pi-agent-core 集成，Agent 基类
- [ ] 自定义 Tools（project-reader, project-writer）
- [ ] 项目模板和文件骨架生成

### Phase 2: 核心 Agent (Week 3-5)

- [ ] Agent ①-⑤（题材分析、架构设计、风格设计、艺术设计、叙事编织）
- [ ] 每个 Agent 的 System Prompt 模板
- [ ] 文件 Schema 验证
- [ ] 用户确认交互流程

### Phase 3: 创作 Agent (Week 6-8)

- [ ] Agent ⑥-⑧（世界观、人物设计、故事设计）
- [ ] Agent ⑨ 章节写手（核心难点）
- [ ] 上下文管理优化
- [ ] 增量修改支持

### Phase 4: 质量保障 (Week 9-10)

- [ ] Agent ⑩ 编辑审核
- [ ] Agent ⑪ 一致性校验
- [ ] 风格锚定注入机制
- [ ] 审核 → 修改循环

### Phase 5: 流水线完善 (Week 11-12)

- [ ] 完整的 Orchestrator
- [ ] 增量更新传播
- [ ] 状态追踪和恢复
- [ ] 导出功能（TXT/MD）

### Phase 6: 系列支持 (Week 13-14)

- [ ] Series Manager
- [ ] 跨书共享资源
- [ ] 跨书一致性追踪
