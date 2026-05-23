#!/usr/bin/env node
import * as path from "path";
import * as os from "os";
import dotenv from "dotenv";
import { Command } from "commander";

// Load .env from ~/.fictia/.env (user-level config)
dotenv.config({ path: path.join(os.homedir(), ".fictia", ".env") });
import { registerNewCommand } from "./commands/new.js";
import { registerStartCommand } from "./commands/start.js";
import { registerResumeCommand } from "./commands/resume.js";
import { registerStatusCommand } from "./commands/status.js";
import { registerRunCommand } from "./commands/run.js";
import { registerWriteCommand } from "./commands/write.js";
import { registerReviewCommand } from "./commands/review.js";
import { registerCheckCommand } from "./commands/check.js";
import { registerEditCommand } from "./commands/edit.js";
import { registerRedoCommand } from "./commands/redo.js";
import { registerConfirmCommand } from "./commands/confirm.js";
import { registerExportCommand } from "./commands/export.js";
import { registerConfigCommand } from "./commands/config.js";
import { registerSeriesCommand } from "./commands/series.js";
import { registerInitCommand } from "./commands/init.js";

const program = new Command();

program
  .name("fictia")
  .description("AI Agent 驱动的全流程小说创作 CLI 框架")
  .version("1.0.0");

registerNewCommand(program);
registerStartCommand(program);
registerResumeCommand(program);
registerStatusCommand(program);
registerRunCommand(program);
registerWriteCommand(program);
registerReviewCommand(program);
registerCheckCommand(program);
registerEditCommand(program);
registerRedoCommand(program);
registerConfirmCommand(program);
registerExportCommand(program);
registerConfigCommand(program);
registerSeriesCommand(program);
registerInitCommand(program);

program.parse();
