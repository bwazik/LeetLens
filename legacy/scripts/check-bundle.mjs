/**
 * Fails when the production build carries anything of the dev-only generator:
 * key-shaped strings, key variable names, the local route, or the screen itself.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const DIST = path.join(process.cwd(), "dist");
const FORBIDDEN = [
  [/OPENCODE_API_KEY|GEMINI_API_KEY|GROQ_API_KEY/, "a key variable name"],
  [/sk-[A-Za-z0-9_-]{16,}/, "a key-shaped string (sk-)"],
  [/AIza[0-9A-Za-z_-]{30,}/, "a key-shaped string (AIza)"],
  [/gsk_[A-Za-z0-9]{20,}/, "a key-shaped string (gsk_)"],
  [/__generate/, "the local generator route"],
  [/x-generate/, "the generator header"],
  [/GenerateScreen|LeetLens · generate/, "the generate screen"],
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

let files;
try {
  files = walk(DIST);
} catch {
  console.error("check-bundle: no dist folder. Run the build first.");
  process.exit(2);
}
const problems = [];
// Any value held in .env.local must not appear in the build either.
const localValues = [];
try {
  for (const line of readFileSync(path.join(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
    const value = /^\s*(?:export\s+)?[A-Z0-9_]+\s*=\s*["']?([^"'#\s]{8,})/.exec(line)?.[1];
    if (value) localValues.push(value);
  }
} catch {
  // no .env.local: nothing more to look for
}
for (const file of files) {
  if (!/\.(js|css|html|map|json|txt)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const [pattern, what] of FORBIDDEN) {
    if (pattern.test(text)) problems.push(path.relative(DIST, file) + " contains " + what);
  }
  if (localValues.some((value) => text.includes(value)))
    problems.push(path.relative(DIST, file) + " contains a value from .env.local");
}
if (problems.length > 0) {
  console.error("check-bundle failed:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("check-bundle: " + String(files.length) + " files, no generator or key traces.");
