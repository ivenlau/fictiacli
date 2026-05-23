import chalk from "chalk";

export const log = {
  info: (msg: string) => console.log(chalk.blue("ℹ"), msg),
  success: (msg: string) => console.log(chalk.green("✔"), msg),
  warn: (msg: string) => console.log(chalk.yellow("⚠"), msg),
  error: (msg: string) => console.log(chalk.red("✖"), msg),
  step: (current: number, total: number, msg: string) =>
    console.log(chalk.cyan(`[${current}/${total}]`), msg),
  title: (msg: string) => console.log(chalk.bold.underline(msg)),
  dim: (msg: string) => console.log(chalk.dim(msg)),
  agent: (name: string, msg: string) =>
    console.log(chalk.magenta(`[Agent: ${name}]`), msg),
  divider: () => console.log(chalk.dim("─".repeat(60))),
};

export function createSpinner(text: string) {
  // Dynamic import ora (ESM)
  return {
    start: () => log.info(text),
    succeed: (msg?: string) => log.success(msg ?? text),
    fail: (msg?: string) => log.error(msg ?? text),
    stop: () => {},
  };
}
