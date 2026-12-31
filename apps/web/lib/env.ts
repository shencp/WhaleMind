import fs from "node:fs";
import path from "node:path";

/**
 * Server-only env loader.
 *
 * Next runs with `apps/web` as its cwd, while local secrets live in the
 * repository-root .env. Only this Node process reads the file; values are
 * never exposed through NEXT_PUBLIC_* or serialized to the browser.
 */
export function getServerEnv(): NodeJS.ProcessEnv {
  const fileEnv: Record<string, string> = {};
  let dir = process.cwd();
  for (let depth = 0; depth < 5; depth += 1) {
    const candidate = path.join(dir, ".env");
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const raw = fs.readFileSync(candidate, "utf8").replace(/^\uFEFF/, "");
        for (const line of raw.split(/\r?\n/)) {
          const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
          if (!match) continue;
          let value = match[2].trim();
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }
          fileEnv[match[1]] = value;
        }
        break;
      }
    } catch {
      // Keep looking for a readable .env; process environment still works.
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return { ...fileEnv, ...process.env };
}
