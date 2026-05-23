import { Agent, type AgentTool } from "@earendil-works/pi-agent-core";
import type { Model } from "@earendil-works/pi-ai";
import { loadPromptTemplate } from "../utils/prompt-loader.js";
import { readFileSafe, listFiles } from "../utils/file.js";
import { buildCharacterRegistry } from "../utils/context-extractor.js";
import * as path from "path";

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
  userDirective?: string;
  isRedo?: boolean;
  incrementalTarget?: string;
}

export abstract class FictiaAgentBase {
  protected abstract stageName: StageName;
  protected abstract agentName: string;
  protected projectDir: string;
  protected model: Model<any>;
  protected tools: AgentTool<any>[];

  constructor(projectDir: string, model: Model<any>, tools: AgentTool<any>[]) {
    this.projectDir = projectDir;
    this.model = model;
    this.tools = tools;
  }

  get name(): string {
    return this.agentName;
  }

  get stage(): StageName {
    return this.stageName;
  }

  /**
   * Build system prompt: base prompt + style guide anchoring + project context.
   */
  protected async buildSystemPrompt(): Promise<string> {
    const basePrompt = await loadPromptTemplate(this.agentName);
    const styleGuide = await this.readStyleGuide();

    if (styleGuide) {
      return basePrompt.replace(
        "# 专业能力",
        `# 风格锚定 (所有产出必须严格遵守)\n\n${styleGuide}\n\n# 专业能力`
      );
    }

    return basePrompt;
  }

  /**
   * Read style-guide.md as an anchor for all agents.
   */
  protected async readStyleGuide(): Promise<string | null> {
    return readFileSafe(path.join(this.projectDir, "style-guide.md"));
  }

  /**
   * Read a project file by relative path.
   */
  protected async readProjectFile(relativePath: string): Promise<string> {
    const content = await readFileSafe(
      path.join(this.projectDir, relativePath)
    );
    return content ?? "";
  }

  /**
   * Build the context block from multiple input files.
   */
  protected async buildContext(files: string[]): Promise<string> {
    const parts: string[] = [];
    for (const file of files) {
      const content = await this.readProjectFile(file);
      if (content) {
        parts.push(`## ${file}\n\n${content}`);
      }
    }
    return parts.join("\n\n---\n\n");
  }

  /**
   * Load all character files and build a lightweight registry (Tier 1).
   * Scans characters/ directory for protagonist.md, antagonist.md, and supporting/*.md.
   */
  protected async loadCharacterRegistry(): Promise<string> {
    const charDir = path.join(this.projectDir, "characters");
    const candidates = [
      path.join(charDir, "protagonist.md"),
      path.join(charDir, "antagonist.md"),
      ...await listFiles(path.join(charDir, "supporting"), { extensions: [".md"] }),
    ];

    const characterFiles: { path: string; content: string }[] = [];
    for (const filePath of candidates) {
      const content = await readFileSafe(filePath);
      if (content) {
        characterFiles.push({
          path: path.relative(this.projectDir, filePath).replace(/\\/g, "/"),
          content,
        });
      }
    }

    return buildCharacterRegistry(characterFiles);
  }

  /**
   * For incremental stages: check if there's more work to do.
   * Override in agents that support incremental execution.
   */
  async hasMoreWork(): Promise<boolean> {
    return false;
  }

  /**
   * For incremental stages: describe the next work item (e.g. "ch03").
   * Override in agents that support incremental execution.
   */
  async getNextWorkItem(): Promise<string | null> {
    return null;
  }

  /**
   * Execute the agent's work.
   */
  abstract run(options?: AgentRunOptions): Promise<AgentRunResult>;

  /**
   * Run an Agent with the given system prompt and input, collecting the output.
   */
  protected async runAgent(
    systemPrompt: string,
    input: string,
    thinkingLevel: string = "medium"
  ): Promise<string> {
    const agent = new Agent({
      initialState: {
        systemPrompt,
        tools: this.tools,
        model: this.model,
        thinkingLevel: thinkingLevel as any,
      },
    });

    await agent.prompt(input);
    await agent.waitForIdle();

    // Extract the last assistant message as output
    const messages = agent.state.messages;
    const assistantMessages = messages.filter(
      (m: any) => m.role === "assistant"
    );
    if (assistantMessages.length === 0) {
      throw new Error(
        `Agent "${this.agentName}" 未返回任何结果。请检查: ` +
        `1) API Key 是否已设置 (${this.model.provider} 需要对应的环境变量); ` +
        `2) 模型 ${this.model.name} 是否可用; ` +
        `3) 网络连接是否正常`
      );
    }

    const lastMessage = assistantMessages[assistantMessages.length - 1] as any;

    // Check for error in message
    if (lastMessage.stopReason === "error" && lastMessage.errorMessage) {
      throw new Error(`Agent "${this.agentName}" 调用失败: ${lastMessage.errorMessage}`);
    }

    if (typeof lastMessage.content === "string") {
      const text = lastMessage.content.trim();
      if (!text) {
        throw new Error(`Agent "${this.agentName}" 返回了空内容`);
      }
      return text;
    }

    // Handle content blocks
    if (Array.isArray(lastMessage.content)) {
      const text = lastMessage.content
        .filter((block: any) => block.type === "text")
        .map((block: any) => block.text)
        .join("\n")
        .trim();
      if (!text) {
        throw new Error(`Agent "${this.agentName}" 返回了空内容`);
      }
      return text;
    }

    throw new Error(`Agent "${this.agentName}" 返回了无法解析的内容`);
  }

  /**
   * Get input files for this stage (used by update propagation).
   */
  abstract getInputFiles(): string[];

  /**
   * Get output files for this stage.
   */
  abstract getOutputFiles(): string[];
}
