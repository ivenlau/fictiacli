import * as fs from "fs/promises";
import * as path from "path";
import { parseYaml, dumpYaml } from "../utils/yaml.js";
import { writeFile, ensureDir, readFileSafe } from "../utils/file.js";

export interface SeriesConfig {
  name: string;
  created: string;
  books: BookEntry[];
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

  async loadConfig(): Promise<SeriesConfig> {
    const content = await readFileSafe(path.join(this.seriesDir, "series.yaml"));
    if (!content) throw new Error("series.yaml not found");
    return parseYaml<SeriesConfig>(content);
  }

  async saveConfig(config: SeriesConfig): Promise<void> {
    await writeFile(
      path.join(this.seriesDir, "series.yaml"),
      dumpYaml(config)
    );
  }

  async createSeries(name: string): Promise<void> {
    const config: SeriesConfig = {
      name,
      created: new Date().toISOString(),
      books: [],
    };

    await ensureDir(path.join(this.seriesDir, "world"));
    await ensureDir(path.join(this.seriesDir, "characters", "supporting"));
    await ensureDir(path.join(this.seriesDir, "cross-book"));
    await ensureDir(path.join(this.seriesDir, "books"));

    await writeFile(
      path.join(this.seriesDir, "series.yaml"),
      dumpYaml(config)
    );
  }

  async addBook(bookName: string): Promise<string> {
    const config = await this.loadConfig();
    const bookId = `book-${String(config.books.length + 1).padStart(2, "0")}`;
    const bookDir = path.join(
      this.seriesDir,
      "books",
      `${bookId}-${slugify(bookName)}`
    );

    await this.createBookSkeleton(bookDir, bookId, bookName);

    config.books.push({
      id: bookId,
      name: bookName,
      directory: path.relative(this.seriesDir, bookDir).replace(/\\/g, "/"),
      status: "not_started",
    });

    await this.saveConfig(config);
    return bookDir;
  }

  private async createBookSkeleton(
    bookDir: string,
    bookId: string,
    bookName: string
  ): Promise<void> {
    const dirs = [
      "characters/supporting",
      "outline/chapters",
      "chapters/act-1",
      "chapters/act-2",
      "chapters/act-3",
      "reviews",
    ];

    for (const dir of dirs) {
      await ensureDir(path.join(bookDir, dir));
    }

    const projectYaml = dumpYaml({
      name: bookName,
      series_id: bookId,
      created: new Date().toISOString(),
      last_modified: new Date().toISOString(),
      version: 1,
      pipeline: {},
      chapters: { total: 0, written: 0, confirmed: 0 },
    });

    await writeFile(path.join(bookDir, "project.yaml"), projectYaml);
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
