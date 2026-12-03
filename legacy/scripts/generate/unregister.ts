/**
 * The inverse of registration: find a registered problem by number or title, say
 * exactly what removing it deletes, and remove all of it in one step so the same
 * number can be generated again from scratch.
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { formatFiles, refreshReadme } from "./housekeeping";
import { MODEL_FOLDER } from "./write";

export interface Registered {
  folder: string;
  id: string;
  label: string;
  /** The pattern that lists it, when one does. */
  pattern?: string;
  /** True when removing it would leave that pattern with no problems. */
  emptiesPattern: boolean;
  /** False for the folder every generated problem is modelled on. */
  removable: boolean;
  why?: string;
}

const demos = (root: string): string => path.join(root, "src", "demos");

/**
 * Every removal attempt leaves a line per step in .generate-debug/remove.log, which
 * the repo ignores. A failure he can quote is worth more than a message he saw for
 * half a second.
 */
export function logRemoval(root: string, parts: string[]): void {
  try {
    const dir = path.join(root, ".generate-debug");
    mkdirSync(dir, { recursive: true });
    appendFileSync(
      path.join(dir, "remove.log"),
      [new Date().toISOString(), ...parts].join(" ") + "\n",
    );
  } catch {
    // A log that cannot be written must never stop a removal.
  }
}

function norm(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function registeredFolders(root: string): string[] {
  const index = readFileSync(path.join(demos(root), "index.ts"), "utf8");
  return [...index.matchAll(/^import \{ demo as \w+ \} from "\.\/(\w+)";$/gm)].map(
    (match) => match[1] ?? "",
  );
}

function patternLists(text: string): Array<{ name: string; ids: string[] }> {
  return [...text.matchAll(/name:\s*"([^"]+)",\s*problems:\s*\[([^\]]*)\]/g)].map((match) => ({
    name: match[1] ?? "",
    ids: [...(match[2] ?? "").matchAll(/"([^"]+)"/g)].map((found) => found[1] ?? ""),
  }));
}

function patternOf(root: string, id: string): { name: string; count: number } | undefined {
  const lists = patternLists(readFileSync(path.join(demos(root), "patterns.ts"), "utf8"));
  for (const list of lists) {
    if (list.ids.includes(id)) return { name: list.name, count: list.ids.length };
  }
  return undefined;
}

/** Every registered problem whose id ends in the number, or whose title is the one given. */
export function findRegistered(root: string, number: number, title: string): Registered[] {
  const wanted = norm(title);
  const found: Registered[] = [];
  for (const folder of registeredFolders(root)) {
    const file = path.join(demos(root), folder, "index.ts");
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    const id = /\bid:\s*"([^"]+)"/.exec(text)?.[1];
    const label = /\blabel:\s*"([^"]+)"/.exec(text)?.[1] ?? id ?? folder;
    if (!id) continue;
    const byNumber = Number.isInteger(number) && number > 0 && id.endsWith("-" + String(number));
    const byTitle = wanted.length >= 3 && norm(label.replace(/^\d+\s*·\s*/, "")) === wanted;
    if (!byNumber && !byTitle) continue;
    const pattern = patternOf(root, id);
    const removable = folder !== MODEL_FOLDER;
    found.push({
      folder,
      id,
      label,
      ...(pattern ? { pattern: pattern.name } : {}),
      emptiesPattern: pattern !== undefined && pattern.count <= 1,
      removable,
      ...(removable
        ? {}
        : { why: "every generated problem is modelled on this folder, so it stays" }),
    });
  }
  return found;
}

/** Plain sentences naming everything a removal deletes. */
export function describeRemoval(root: string, problem: Registered): string[] {
  const goldens = goldenFiles(root, problem.id);
  return [
    "the folder src/demos/" + problem.folder + "/ and every file in it",
    goldens.length > 0
      ? "its " + String(goldens.length) + " golden files in src/demos/__golden__/"
      : "its golden files (none are saved)",
    "its import and entry in src/demos/index.ts",
    "its id in the " + (problem.pattern ?? "pattern") + " list in src/demos/patterns.ts",
    "its entry in the folder map in src/demos/structure.test.ts",
    "and the problem count and list in README.md, which are regenerated",
  ];
}

function goldenFiles(root: string, id: string): string[] {
  const dir = path.join(demos(root), "__golden__");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.startsWith(id + "."));
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when the text still names the folder anywhere, as a word. */
function mentions(text: string, name: string): boolean {
  return new RegExp("\\b" + escape(name) + "\\b").test(text);
}

/** What the tree looks like, in plain words, when a removal cannot go ahead. */
export function diagnoseRemoval(root: string, problem: { folder: string; id: string }): string[] {
  const found: string[] = [];
  const folder = path.join(demos(root), problem.folder);
  if (!existsSync(folder)) found.push("src/demos/" + problem.folder + "/ does not exist");
  const indexFile = path.join(demos(root), "index.ts");
  const index = existsSync(indexFile) ? readFileSync(indexFile, "utf8") : "";
  if (!new RegExp('from "\\./' + escape(problem.folder) + '"').test(index)) {
    found.push("src/demos/index.ts does not import ./" + problem.folder);
  }
  const patternsFile = path.join(demos(root), "patterns.ts");
  const patterns = existsSync(patternsFile) ? readFileSync(patternsFile, "utf8") : "";
  if (patternOf(root, problem.id) === undefined) {
    found.push("src/demos/patterns.ts does not list " + problem.id);
  }
  const structureFile = path.join(demos(root), "structure.test.ts");
  if (existsSync(structureFile)) {
    const structure = readFileSync(structureFile, "utf8");
    if (!mentions(structure, problem.folder)) {
      found.push("src/demos/structure.test.ts does not mention " + problem.folder);
    }
  }
  for (const name of ["index.ts", "patterns.ts", "structure.test.ts"]) {
    const full = path.join(demos(root), name);
    if (!existsSync(full)) continue;
    try {
      appendFileSync(full, "");
    } catch {
      found.push("src/demos/" + name + " cannot be written (read-only?)");
    }
  }
  void patterns;
  return found;
}

/**
 * The inverse of registration, in one step. Every edit is worked out and checked
 * before a single file is written, the writes are put back if formatting or the
 * README fails, and the folder and its goldens are deleted last. A file this
 * cannot read the shape of stops the whole removal, so the registry is never left
 * importing a folder that is gone.
 */
export function unregisterProblem(root: string, problem: { folder: string; id: string }): void {
  logRemoval(root, ["start", problem.id, problem.folder]);
  try {
    removeProblemSteps(root, problem);
    logRemoval(root, ["done", problem.id]);
  } catch (error) {
    const found = diagnoseRemoval(root, problem);
    const reason = (error as Error).message;
    logRemoval(root, [
      "failed",
      problem.id,
      reason,
      ...(found.length > 0 ? ["found:", found.join("; ")] : []),
    ]);
    throw new Error(
      found.length > 0 ? reason + " What I found: " + found.join("; ") + "." : reason,
      { cause: error },
    );
  }
}

function removeProblemSteps(root: string, problem: { folder: string; id: string }): void {
  if (problem.folder === MODEL_FOLDER) throw new Error("that folder is the model and stays");
  if (!registeredFolders(root).includes(problem.folder)) {
    throw new Error(problem.folder + " is not in the registry");
  }
  const folderRe = escape(problem.folder);

  const indexPath = path.join(demos(root), "index.ts");
  const patternsPath = path.join(demos(root), "patterns.ts");
  const structurePath = path.join(demos(root), "structure.test.ts");

  const indexOriginal = readFileSync(indexPath, "utf8");
  const patternsOriginal = readFileSync(patternsPath, "utf8");
  const structureOriginal = existsSync(structurePath)
    ? readFileSync(structurePath, "utf8")
    : undefined;

  // The alias is whatever the file calls it (index.ts uses the folder name,
  // structure.test.ts uses demo<number>), so the import is found by its source.
  const aliasRe = new RegExp(
    '^import \\{ demo as (\\w+) \\} from "\\./' + folderRe + '";\\r?\\n',
    "m",
  );
  const importMatch = aliasRe.exec(indexOriginal);
  if (!importMatch) {
    throw new Error(
      "src/demos/index.ts does not import " +
        problem.folder +
        " in the shape this reads, so nothing was removed",
    );
  }
  const alias = importMatch[1] ?? "";
  let index = indexOriginal.replace(aliasRe, "");
  const entryRe = new RegExp("^\\s*" + escape(alias) + ",\\r?\\n", "m");
  if (!entryRe.test(index)) {
    throw new Error(
      "src/demos/index.ts imports " +
        problem.folder +
        " but does not list " +
        alias +
        " in the registry, so nothing was removed",
    );
  }
  index = index.replace(entryRe, "");
  if (
    mentions(index, problem.folder) ||
    new RegExp("^\\s*" + escape(alias) + ",", "m").test(index)
  ) {
    throw new Error(
      "src/demos/index.ts still names " +
        problem.folder +
        " after the edit, so nothing was removed",
    );
  }

  const patterns = patternsOriginal.replace(
    /(name:\s*"[^"]+",\s*problems:\s*\[)([^\]]*)(\])/g,
    (all, open: string, body: string, close: string) => {
      const ids = [...body.matchAll(/"([^"]+)"/g)].map((found) => found[1] ?? "");
      if (!ids.includes(problem.id)) return all;
      return (
        open +
        ids
          .filter((id) => id !== problem.id)
          .map((id) => '"' + id + '"')
          .join(", ") +
        close
      );
    },
  );
  if (patternLists(patterns).some((list) => list.ids.includes(problem.id))) {
    throw new Error(
      "src/demos/patterns.ts still lists " +
        problem.id +
        " in a shape this reads, so nothing was removed",
    );
  }

  let structure = structureOriginal;
  if (structure !== undefined && mentions(structure, problem.folder)) {
    const structureImport = new RegExp(
      '^import \\{ demo as \\w+ \\} from "\\./' + folderRe + '";\\r?\\n',
      "m",
    );
    if (!structureImport.test(structure)) {
      throw new Error(
        "src/demos/structure.test.ts imports " +
          problem.folder +
          " in a shape this reads, so nothing was removed",
      );
    }
    structure = structure.replace(structureImport, "");
    const mapEntry = new RegExp("^\\s*" + folderRe + ": \\w+,\\r?\\n", "m");
    if (!mapEntry.test(structure)) {
      throw new Error(
        "src/demos/structure.test.ts does not map " +
          problem.folder +
          " in the shape this reads, so nothing was removed",
      );
    }
    structure = structure.replace(mapEntry, "");
    if (mentions(structure, problem.folder)) {
      throw new Error(
        "src/demos/structure.test.ts still names " +
          problem.folder +
          " after the edit, so nothing was removed",
      );
    }
  }

  const touched = [indexPath, patternsPath];
  if (structure !== undefined) touched.push(structurePath);
  try {
    writeFileSync(indexPath, index);
    writeFileSync(patternsPath, patterns);
    if (structure !== undefined) writeFileSync(structurePath, structure);
    logRemoval(root, ["wrote", path.basename(indexPath) + "," + path.basename(patternsPath)]);
    formatFiles(root, touched);
    refreshReadme(root);
  } catch (error) {
    writeFileSync(indexPath, indexOriginal);
    writeFileSync(patternsPath, patternsOriginal);
    if (structureOriginal !== undefined) writeFileSync(structurePath, structureOriginal);
    throw error;
  }

  logRemoval(root, ["deleting", problem.folder]);
  rmSync(path.join(demos(root), problem.folder), { recursive: true, force: true });
  for (const name of goldenFiles(root, problem.id)) {
    rmSync(path.join(demos(root), "__golden__", name), { force: true });
  }
}
