import chalk from "chalk";
import readline from "readline";

/**
 * Check if a character is "wide" (takes 2 terminal columns).
 * Covers CJK unified ideographs, CJK compatibility, kana, hangul, fullwidth forms.
 */
function isWideChar(ch: string): boolean {
  const code = ch.codePointAt(0)!;
  return (
    (code >= 0x1100 && code <= 0x115f) || // Hangul Jamo
    (code >= 0x2e80 && code <= 0x303e) || // CJK Radicals, Kangxi, Ideographic Description, CJK Symbols
    (code >= 0x3040 && code <= 0x33bf) || // Hiragana, Katakana, Bopomofo, Hangul Compatibility, CJK Strokes, Katakana Extension, CJK Enclosed Letters, CJK Compatibility
    (code >= 0x3400 && code <= 0x4dbf) || // CJK Unified Ideographs Extension A
    (code >= 0x4e00 && code <= 0xa4cf) || // CJK Unified Ideographs, Yi
    (code >= 0xac00 && code <= 0xd7af) || // Hangul Syllables
    (code >= 0xf900 && code <= 0xfaff) || // CJK Compatibility Ideographs
    (code >= 0xfe10 && code <= 0xfe6f) || // Vertical Forms, CJK Compatibility Forms, Small Form Variants
    (code >= 0xff01 && code <= 0xff60) || // Fullwidth Forms
    (code >= 0xffe0 && code <= 0xffe6) || // Fullwidth Signs
    (code >= 0x20000 && code <= 0x2fa1f)  // CJK Extension B-F, Compatibility Ideographs Supplement
  );
}

/**
 * Get the terminal column width of a character (1 or 2).
 */
function charWidth(ch: string): number {
  return isWideChar(ch) ? 2 : 1;
}

/**
 * Erase the last character from the terminal, handling wide (2-column) chars.
 * Returns the text with the last character removed.
 */
function eraseLastChar(text: string): string {
  if (text.length === 0) return text;

  // Handle surrogate pairs for characters outside BMP
  const lastCode = text.codePointAt(text.length - 1)!;
  const charLen = lastCode > 0xffff ? 2 : 1;
  const lastChar = text.slice(-charLen);
  const width = charWidth(lastChar);

  // Backspace, then overwrite with spaces, then backspace again
  for (let i = 0; i < width; i++) {
    process.stdout.write("\b");
  }
  for (let i = 0; i < width; i++) {
    process.stdout.write(" ");
  }
  for (let i = 0; i < width; i++) {
    process.stdout.write("\b");
  }

  return text.slice(0, -charLen);
}

/**
 * Prompt for multiline text input in the terminal.
 * - Enter: submit
 * - Ctrl+J: newline (Windows terminals don't distinguish Shift+Enter from Enter)
 * - Esc: cancel (returns null)
 * - Input starts on the line below the prompt message.
 */
export function promptMultilineInput(message: string): Promise<string | null> {
  return new Promise((resolve) => {
    console.log(chalk.cyan(`? ${message}`) + chalk.dim("  (Ctrl+J 换行, Esc 取消)"));

    const lines: string[] = [""];

    readline.emitKeypressEvents(process.stdin);
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
    }
    process.stdin.resume();

    process.stdout.write("> ");

    const cleanup = () => {
      process.stdin.removeListener("keypress", onKeypress);
      if (process.stdin.isTTY) {
        process.stdin.setRawMode(false);
      }
      process.stdin.pause();
    };

    const onKeypress = (_ch: string, key: { name: string; sequence: string; ctrl: boolean; shift: boolean; meta: boolean }) => {
      if (!key) return;

      // Esc → cancel
      if (key.name === "escape") {
        cleanup();
        console.log(chalk.dim("\n  已取消"));
        resolve(null);
        return;
      }

      // Enter (no ctrl) → submit
      if (key.name === "return" && !key.ctrl) {
        cleanup();
        const text = lines.join("\n").trim();
        console.log();
        resolve(text || null);
        return;
      }

      // Ctrl+J → newline (Ctrl+Enter fallback for Windows)
      if (key.name === "j" && key.ctrl) {
        lines.push("");
        process.stdout.write("\n  ");
        return;
      }

      // Backspace
      if (key.name === "backspace") {
        const currentLine = lines[lines.length - 1];
        if (currentLine.length > 0) {
          lines[lines.length - 1] = eraseLastChar(currentLine);
        } else if (lines.length > 1) {
          // Empty line, remove it and redraw cursor on previous line
          lines.pop();
          // Move up one line and clear it
          process.stdout.write("\x1B[1A"); // cursor up
          process.stdout.write("\x1B[2K"); // clear line
          process.stdout.write("\r> " + lines[lines.length - 1]);
        }
        return;
      }

      // Ctrl+C → cancel
      if (key.ctrl && key.name === "c") {
        cleanup();
        console.log(chalk.dim("\n  已取消"));
        resolve(null);
        return;
      }

      // Regular printable character
      if (key.sequence && !key.ctrl && !key.meta && key.name !== "return") {
        lines[lines.length - 1] += key.sequence;
        process.stdout.write(key.sequence);
      }
    };

    process.stdin.on("keypress", onKeypress);
  });
}
