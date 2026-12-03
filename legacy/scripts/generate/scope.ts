/**
 * Scope enforcement, in code. A generated problem may change its own folder, its
 * own golden files and the named registration files, and nothing else. Anything
 * outside that is a rejection, whatever the model or a person's script claims.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";

/** Files a new problem is allowed to touch beyond its own folder. */
export const REGISTRATION_FILES = ["src/demos/index.ts", "src/demos/patterns.ts", "README.md"];

export interface ScopeResult {
  ok: boolean;
  /** Changed paths that are outside the allowed set. */
  outside: string[];
}

function clean(file: string): string | null {
  const unified = file.replace(/\\/g, "/");
  if (path.posix.isAbsolute(unified)) return null;
  const normal = path.posix.normalize(unified);
  return normal.startsWith("../") || normal === ".." ? null : normal;
}

/** `folder` is the directory name under src/demos; `id` is the problem id used in golden names. */
export function checkScope(changed: string[], folder: string, id: string): ScopeResult {
  const outside: string[] = [];
  for (const file of changed) {
    const normal = clean(file);
    const inside =
      normal !== null &&
      (normal.startsWith("src/demos/" + folder + "/") ||
        normal.startsWith("src/demos/__golden__/" + id + ".") ||
        REGISTRATION_FILES.includes(normal));
    if (!inside) outside.push(file);
  }
  return { ok: outside.length === 0, outside };
}

/** Every path git sees as changed or new, including both sides of a rename. */
export function changedPaths(cwd: string): string[] {
  const out = execFileSync("git", ["status", "--porcelain", "-uall", "-z"], {
    cwd,
    encoding: "utf8",
  });
  const parts = out.split("\0").filter((part) => part.length > 0);
  const files: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const entry = parts[index] ?? "";
    files.push(entry.slice(3));
    if (entry[0] === "R" || entry[0] === "C") index += 1;
    if (entry[0] === "R" || entry[0] === "C") files.push(parts[index] ?? "");
  }
  return files;
}
