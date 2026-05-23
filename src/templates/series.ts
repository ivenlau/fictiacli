import * as path from "path";
import { ensureDir, writeFile } from "../utils/file.js";
import { dumpYaml } from "../utils/yaml.js";
import type { SeriesConfig, BookEntry } from "../core/series-manager.js";

export interface SeriesOptions {
  name: string;
  books?: { name: string }[];
}

/**
 * Create a series project skeleton with shared world and character libraries.
 */
export async function createSeriesProject(
  seriesDir: string,
  options: SeriesOptions
): Promise<void> {
  // Create shared directories
  const sharedDirs = [
    "world",
    "characters/supporting",
    "cross-book",
    "books",
  ];

  for (const dir of sharedDirs) {
    await ensureDir(path.join(seriesDir, dir));
  }

  // Create series config
  const books: BookEntry[] = (options.books ?? []).map((book, index) => ({
    id: `book-${String(index + 1).padStart(2, "0")}`,
    name: book.name,
    directory: `books/book-${String(index + 1).padStart(2, "0")}-${slugify(book.name)}`,
    status: "not_started" as const,
  }));

  const config: SeriesConfig = {
    name: options.name,
    created: new Date().toISOString(),
    books,
  };

  await writeFile(
    path.join(seriesDir, "series.yaml"),
    dumpYaml(config)
  );

  // Create shared placeholder files
  const placeholders: Record<string, string> = {
    "world/setting.md": "# 系列世界观设定\n\n> 所有书籍共享的世界观\n",
    "world/rules.md": "# 系列世界规则\n\n> 所有书籍共享的世界规则\n",
    "world/timeline.md": "# 系列时间线\n\n> 跨书时间线\n",
    "characters/protagonist.md": "# 主角\n\n> 系列主角设定\n",
    "characters/antagonist.md": "# 反派\n\n> 系列反派设定\n",
  };

  for (const [file, content] of Object.entries(placeholders)) {
    await writeFile(path.join(seriesDir, file), content);
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w一-鿿-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 50);
}
