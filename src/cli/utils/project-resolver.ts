import * as path from "path";
import { fileExists } from "../../utils/file.js";
import { log } from "../../utils/logger.js";

/**
 * Resolve the project directory by walking up from cwd to find project.yaml.
 */
export async function resolveProjectDir(): Promise<string> {
  let dir = process.cwd();

  while (true) {
    if (await fileExists(path.join(dir, "project.yaml"))) {
      return dir;
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }

  log.error("未找到 Fictia 项目。请在项目目录中运行此命令，或使用 `fictia new` 创建新项目。");
  process.exit(1);
}
