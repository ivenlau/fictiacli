export { createProjectReaderTool } from "./project-reader.js";
export { createProjectWriterTool } from "./project-writer.js";
export { createEditProjectFileTool } from "./edit-project-file.js";
export { createListProjectFilesTool } from "./list-project-files.js";
export { createGetChapterContextTool } from "./get-chapter-context.js";
export { createGetCharacterTool } from "./get-character.js";
export { createWordCounterTool } from "./word-counter-tool.js";
export { createStyleValidatorTool } from "./style-validator.js";
export { createConsistencyScanTool } from "./consistency-scan.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import { createProjectReaderTool } from "./project-reader.js";
import { createProjectWriterTool } from "./project-writer.js";
import { createEditProjectFileTool } from "./edit-project-file.js";
import { createListProjectFilesTool } from "./list-project-files.js";
import { createGetChapterContextTool } from "./get-chapter-context.js";
import { createGetCharacterTool } from "./get-character.js";
import { createWordCounterTool } from "./word-counter-tool.js";
import { createStyleValidatorTool } from "./style-validator.js";
import { createConsistencyScanTool } from "./consistency-scan.js";

/**
 * Create the standard set of tools for a Fictia agent.
 */
export function createStandardTools(projectDir: string): AgentTool[] {
  return [
    createProjectReaderTool(projectDir),
    createProjectWriterTool(projectDir),
    createEditProjectFileTool(projectDir),
    createListProjectFilesTool(projectDir),
    createWordCounterTool(),
  ];
}

/**
 * Create the full set of tools including specialized ones.
 */
export function createFullTools(projectDir: string): AgentTool[] {
  return [
    ...createStandardTools(projectDir),
    createGetChapterContextTool(projectDir),
    createGetCharacterTool(projectDir),
    createStyleValidatorTool(projectDir),
    createConsistencyScanTool(projectDir),
  ];
}
