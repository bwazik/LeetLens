/**
 * Registration is the last step and the only one that touches the registry. It
 * runs after the gates pass and a person has named the pattern the problem
 * teaches; a failed run never gets here.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { formatFiles, refreshReadme } from "./housekeeping";

/** The named pattern's list with this id appended. Text in, text out, so it can be tested alone. */
export function withIdInPattern(text: string, input: { id: string; pattern: string }): string {
  const entry = new RegExp(
    '(name: "' +
      input.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      '",\\s*problems: \\[)([^\\]]*)(\\])',
  );
  if (!entry.test(text)) throw new Error('no pattern named "' + input.pattern + '" in patterns.ts');
  return text.replace(entry, (_all, open: string, body: string, close: string) => {
    const trimmed = body.trim().replace(/,$/, "");
    return open + (trimmed ? trimmed + ", " : "") + '"' + input.id + '"' + close;
  });
}

/** Adds a problem id to the named pattern in src/demos/patterns.ts, and formats it. */
export function addToPattern(root: string, input: { id: string; pattern: string }): void {
  const patternsPath = path.join(root, "src", "demos", "patterns.ts");
  writeFileSync(patternsPath, withIdInPattern(readFileSync(patternsPath, "utf8"), input));
  formatFiles(root, [patternsPath]);
}

export function registerProblem(
  root: string,
  input: { folder: string; id: string; pattern: string },
): void {
  const indexPath = path.join(root, "src", "demos", "index.ts");
  const patternsPath = path.join(root, "src", "demos", "patterns.ts");
  let index = readFileSync(indexPath, "utf8");
  let patterns = readFileSync(patternsPath, "utf8");

  if (index.includes('"./' + input.folder + '"') || patterns.includes('"' + input.id + '"')) {
    throw new Error(input.id + " is already registered");
  }
  // The file may have CRLF endings (a Windows checkout); write back what it has.
  const eol = index.includes("\r\n") ? "\r\n" : "\n";
  const marker = 'import type { DemoSpec } from "../lib/demo";';
  const arrayEnd = eol + "];";
  if (!index.includes(marker) || !index.includes("export const PROBLEMS: DemoSpec[] = [")) {
    throw new Error("src/demos/index.ts is not in the shape registration expects");
  }
  index = index.replace(
    marker,
    "import { demo as " + input.folder + ' } from "./' + input.folder + '";' + eol + marker,
  );
  const end = index.indexOf(arrayEnd, index.indexOf("export const PROBLEMS"));
  if (end < 0) throw new Error("could not find the end of the PROBLEMS list");
  index = index.slice(0, end) + eol + "  " + input.folder + "," + index.slice(end);

  patterns = withIdInPattern(patterns, input);

  // structure.test.ts keeps its own folder-to-demo map; an unmapped folder is an orphan there.
  const structurePath = path.join(root, "src", "demos", "structure.test.ts");
  if (existsSync(structurePath)) {
    let structure = readFileSync(structurePath, "utf8");
    const lastImport = [...structure.matchAll(/^import .*;$/gm)].pop();
    const mapStart = structure.indexOf("const BY_FOLDER");
    const structureEol = structure.includes("\r\n") ? "\r\n" : "\n";
    const mapEnd = structure.indexOf(structureEol + "};", mapStart);
    if (!lastImport || mapStart < 0 || mapEnd < 0) {
      throw new Error("src/demos/structure.test.ts is not in the shape registration expects");
    }
    structure =
      structure.slice(0, mapEnd) +
      structureEol +
      "  " +
      input.folder +
      ": " +
      input.folder +
      "," +
      structure.slice(mapEnd);
    const at = (lastImport.index ?? 0) + lastImport[0].length;
    structure =
      structure.slice(0, at) +
      structureEol +
      "import { demo as " +
      input.folder +
      ' } from "./' +
      input.folder +
      '";' +
      structure.slice(at);
    writeFileSync(structurePath, structure);
  }
  writeFileSync(indexPath, index);
  writeFileSync(patternsPath, patterns);

  formatFiles(
    root,
    [indexPath, patternsPath, structurePath].filter((file) => existsSync(file)),
  );
  refreshReadme(root);
}
