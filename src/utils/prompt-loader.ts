import * as path from "path";
import * as fs from "fs/promises";
import { fileExists } from "./file.js";

const PROMPTS_DIR = "templates/agents";

/**
 * Load a system prompt template for an agent.
 * Looks for templates/agents/{agentName}/system.md
 */
export async function loadPromptTemplate(agentName: string): Promise<string> {
  // Try from project root first, then from package root
  const candidates = [
    path.join(process.cwd(), PROMPTS_DIR, agentName, "system.md"),
    path.join(getPackageRoot(), PROMPTS_DIR, agentName, "system.md"),
  ];

  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return fs.readFile(candidate, "utf-8");
    }
  }

  throw new Error(`Prompt template not found for agent: ${agentName}`);
}

/**
 * Load output specification for an agent.
 */
export async function loadOutputSpec(agentName: string): Promise<string | null> {
  const candidates = [
    path.join(process.cwd(), PROMPTS_DIR, agentName, "output-spec.md"),
    path.join(getPackageRoot(), PROMPTS_DIR, agentName, "output-spec.md"),
  ];

  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return fs.readFile(candidate, "utf-8");
    }
  }

  return null;
}

function getPackageRoot(): string {
  // In development, this is the project root
  // In production, this would be the package root
  return path.resolve(import.meta.dirname ?? process.cwd(), "../..");
}
