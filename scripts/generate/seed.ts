/**
 * The starting file for an approach added to a folder that already exists (a merge).
 *
 * Why this exists. A merge used to ask the model for the whole approach file and for
 * index.ts. The proposal had already decided the id, the label, the summary, the
 * structures the walk keeps and the view that draws each one, and the folder had
 * already decided its typed fields and their parsers - yet the model had to say all
 * of it again, and the failures were exactly there: a `state` it never declared, a
 * view id no plan had, a typed field parsed a second time under another name. So the
 * pipeline writes those parts itself, and the model fills in the two things only it
 * can: the walk's beats in SOURCE and the words and pictures around them (WATCH,
 * NOTES and the body of each view).
 *
 * The gates are still the judge. Nothing here decides whether an approach is right;
 * it only stops the model paying for decisions that were already made.
 */
import ts from "typescript";
import type { ViewKind } from "./menu";
import type { ApproachProposal } from "./proposal";

/** One typed input field the problem folder already declares. */

/**
 * An approach label in Title Case, the way the site writes them.
 *
 * A proposal may say "a window that slides"; the card on the page reads "A
 * Window That Slides". Every word is capitalised except a short joining word in
 * the middle of the label (`of`, `the`, `with`, `and`), which stays lower case,
 * matching the problem titles the site already shows. Ids are left alone: they
 * are kebab-case and nothing depends on the label for routing.
 */
const JOINING = new Set([
  "a",
  "an",
  "the",
  "and",
  "but",
  "or",
  "nor",
  "for",
  "so",
  "yet",
  "as",
  "at",
  "by",
  "in",
  "of",
  "off",
  "on",
  "per",
  "to",
  "up",
  "via",
  "with",
  "from",
  "into",
  "over",
  "than",
  "upon",
]);

function capitalise(word: string): string {
  return word
    .split("-")
    .map((part) => {
      if (part === "") return part;
      if (/[A-Z]/.test(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("-");
}

export function titleCaseLabel(label: string): string {
  const words = label.trim().split(/\s+/);
  return words
    .map((word, index) => {
      const bare = word.replace(/[^A-Za-z]/g, "").toLowerCase();
      const middle = index > 0 && index < words.length - 1;
      if (middle && JOINING.has(bare) && !/[A-Z]/.test(word)) return word.toLowerCase();
      return capitalise(word);
    })
    .join(" ");
}

export interface FolderField {
  name: string;
  hint?: string;
}

/** A string literal for generated code, quotes and all. */
const q = (value: string): string => JSON.stringify(value);

function exported(node: ts.Node): boolean {
  const modifiers = (node as unknown as { modifiers?: readonly ts.ModifierLike[] }).modifiers;
  return (modifiers ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
}

/** The `fields` a problem folder's index.ts declares, in order. */
export function folderFields(indexSource: string): FolderField[] {
  const file = ts.createSourceFile("index.ts", indexSource, ts.ScriptTarget.Latest, true);
  const found: FolderField[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "fields" &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      for (const element of node.initializer.elements) {
        if (!ts.isObjectLiteralExpression(element)) continue;
        let name = "";
        let hint: string | undefined;
        for (const property of element.properties) {
          if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) continue;
          const value = ts.isStringLiteral(property.initializer) ? property.initializer.text : "";
          if (property.name.text === "name" && value !== "") name = value;
          if (property.name.text === "hint" && value !== "") hint = value;
        }
        if (name !== "") found.push(hint === undefined ? { name } : { name, hint });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** The `parse*` functions a problem folder's input.ts exports. */
export function folderParsers(inputSource: string): string[] {
  const file = ts.createSourceFile("input.ts", inputSource, ts.ScriptTarget.Latest, true);
  const names: string[] = [];
  for (const statement of file.statements) {
    if (!ts.isFunctionDeclaration(statement) || statement.name === undefined) continue;
    const name = statement.name.text;
    if (name.startsWith("parse") && exported(statement)) names.push(name);
  }
  return names;
}

/**
 * The parser a folder's input.ts already has for one typed field. A field called
 * `numbers` is `parseNumbers`, a field called `target` is `parseTarget`; failing a
 * name, a parser whose name ends with the field's, then the only parser there is.
 */
export function parserFor(field: FolderField, parsers: string[]): string | undefined {
  const exact = "parse" + field.name.charAt(0).toUpperCase() + field.name.slice(1);
  if (parsers.includes(exact)) return exact;
  const suffix = parsers.filter((name) => name.toLowerCase().endsWith(field.name.toLowerCase()));
  if (suffix.length === 1) return suffix[0];
  if (parsers.length === 1) return parsers[0];
  return undefined;
}

/** `brute-force-pairs` -> `bruteForcePairs`, for the import in index.ts. */
export function exportNameFor(id: string): string {
  const words = id.split("-").filter(Boolean);
  return words
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join("");
}

export interface SeedInput {
  problem: { number: number; title: string };
  /** The problem id, e.g. `two-sum-1`. */
  id: string;
  /** The function name SOURCE declares; ENTRY names it. */
  entry: string;
  approach: ApproachProposal;
  /** The folder's own typed fields, in order: its names are the truth, not the proposal's. */
  fields: FolderField[];
  /** The `parse*` functions the folder's input.ts exports. */
  parsers: string[];
}

/** The extra sources each view kind needs before it can draw anything. */
const EXTRA_SOURCES: Record<ViewKind, string[]> = {
  array: [],
  scalar: [],
  stack: [],
  queue: [],
  map: [],
  heap: ["sizeSource"],
  linked: ["nextSource"],
  tree: ["leftSource", "rightSource", "statusSource", "rootSource"],
  graph: ["columnSource", "statesSource", "edgesSource"],
  grid: ["columnsSource", "statesSource"],
  groups: ["rootSource", "statesSource"],
  trie: ["parentSource", "endsSource", "statesSource"],
};

function viewLiteral(entry: { name: string; kind: string; view: ViewKind }): string {
  const parts = [
    "kind: " + q(entry.view),
    "id: " + q(entry.name),
    "label: " + q(entry.name),
    "source: " + q(entry.name),
  ];
  // A set is the map view with one column, and it has to say so.
  if (entry.view === "map" && entry.kind === "set") parts.push('shape: "set"');
  for (const extra of EXTRA_SOURCES[entry.view]) {
    const suffix = extra.replace(/Source$/, "");
    parts.push(extra + ": " + q(entry.name + suffix.charAt(0).toUpperCase() + suffix.slice(1)));
  }
  return "  { " + parts.join(", ") + " },";
}

function argsLine(field: FolderField, parsers: string[]): string {
  const parser = parserFor(field, parsers);
  return parser === undefined
    ? "    values." + field.name + ' ?? "", // TODO: parse this field the way input.ts does'
    : "    " + parser + "(values." + field.name + ' ?? ""),';
}

/**
 * The approach file, written from the proposal and the folder. The parts marked
 * TODO are the model's: the beats in SOURCE, the WATCH expressions and NOTES words,
 * and whatever each view needs to draw its structure.
 */
export function seedApproachFile(input: SeedInput): string {
  const approach = input.approach;
  const state = approach.state;
  const canvas = state[0];
  if (canvas === undefined) throw new Error("the proposal declares no state to draw");
  const rest = state.slice(1);
  const panels =
    rest.length === 0 ? [] : [rest.slice(0, 4), rest.slice(4)].filter((p) => p.length > 0);
  const watch = state.map((entry) => "  " + q(entry.name) + ",");
  const layout = [
    "export const LAYOUT: PlanLayout = {",
    "  canvas: " + q(canvas.name) + ",",
    ...(panels.length === 0
      ? []
      : [
          "  panels: [",
          ...panels.map(
            (panel, index) =>
              "    { id: " +
              q(index === 0 ? "reads" : "more") +
              ", views: [" +
              panel.map((entry) => q(entry.name)).join(", ") +
              "] },",
          ),
          "  ],",
        ]),
    "};",
  ];
  const fields = input.fields.map((field) => field.name);
  return [
    "/**",
    " * " + String(input.problem.number) + ", approach: " + approach.label + ".",
    " *",
    ...wrap(approach.walk).map((line) => " * " + line),
    ...wrap(approach.summary).map((line) => " * " + line),
    " *",
    " * The pipeline wrote the parts the proposal and this folder already decided; the",
    " * TODO comments mark what is left to fill in.",
    " */",
    'import { runProgram, type WatchEntry } from "../../lib/trace";',
    'import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";',
    'import type { ApproachSpec, StateEntry } from "../../lib/demo";',
    "import { " + input.parsers.join(", ") + ' } from "./input";',
    "",
    "/**",
    " * The walk, in code. The arguments arrive in this order: " + fields.join(", ") + ".",
    " * The names in WATCH and in the views are the proposal's, so name each parameter after",
    " * the structure it carries when the two differ (alias it on the first line instead).",
    " * Put one `// @step key` marker directly after each state change, and keep the",
    " * default input small enough that the run stays inside the beat band. A marker after",
    " * a line that changes nothing a view draws is a beat that repaints the same picture,",
    " * so every beat has to change something on screen.",
    " */",
    "export const SOURCE = `function " + input.entry + "(" + fields.join(", ") + ") {",
    "  // TODO: the algorithm the walk describes, one marker after each state change.",
    "  // Return the answer inline; a row kept in a variable needs a view this file has no id for.",
    "  return [];",
    "}`;",
    "",
    "/** The function declared in SOURCE. */",
    "export const ENTRY = " + q(input.entry) + ";",
    "",
    "/** Captured at every beat. Every name a view reads, a note mentions, or a collection the",
    " * code keeps (an answer row it fills, a stack it pushes) belongs here, and gets a view. */",
    "export const WATCH: WatchEntry[] = [",
    ...watch,
    "];",
    "",
    "/** One sentence per beat, named exactly by its marker key; `{name}` comes from WATCH. */",
    "export const NOTES: Record<string, string> = {",
    "  // TODO: one entry per `// @step key` in SOURCE.",
    "};",
    "",
    "/** The structures the walk keeps, and the view that draws each: from the proposal. */",
    "export const STATE: StateEntry[] = [",
    ...state.map(
      (entry) =>
        "  { name: " +
        q(entry.name) +
        ", kind: " +
        q(entry.kind) +
        ", view: " +
        q(entry.name) +
        " },",
    ),
    "];",
    "",
    "/** One view per structure. Fill in what each kind needs to draw: a row the walk indexes",
    " * needs `pointers` naming the watched index, a map that lights rows needs `statesSource`. */",
    "export const VIEWS: ViewSpec[] = [",
    ...state.map((entry) => viewLiteral(entry)),
    "];",
    "",
    ...layout,
    "",
    "/** How an answer reads: like the worked examples. Change it when the answer is not a list. */",
    "function formatAnswer(value: unknown): string {",
    '  return Array.isArray(value) ? "[" + value.join(", ") + "]" : String(value);',
    "}",
    "",
    "/** The typed values, parsed the way this folder's own input.ts parses them. */",
    "function argsOf(values: Record<string, string>): unknown[] {",
    "  return [",
    ...input.fields.map((field) => argsLine(field, input.parsers)),
    "  ];",
    "}",
    "",
    "export function buildPlan(values: Record<string, string>): Plan {",
    "  const { trace } = runProgram({",
    "    title: " + q(String(input.problem.number) + ". " + input.problem.title) + ",",
    "    input: Object.entries(values)",
    '      .map(([name, value]) => name + " = " + value)',
    '      .join(", "),',
    "    source: SOURCE,",
    "    entry: ENTRY,",
    "    args: argsOf(values),",
    "    watch: WATCH,",
    "    notes: NOTES,",
    "    format: formatAnswer,",
    "  });",
    "",
    "  return toPlan(trace, { id: " +
      q(input.id) +
      ", views: VIEWS, layout: LAYOUT, quote: false });",
    "}",
    "",
    "export const approach: ApproachSpec = {",
    "  id: " + q(approach.id) + ",",
    "  label: " + q(titleCaseLabel(approach.label)) + ",",
    "  summary: " + q(approach.summary) + ",",
    "  build: (values) => buildPlan(values),",
    "  setup: (values) => ({ args: argsOf(values), format: formatAnswer }),",
    "  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },",
    "  state: STATE,",
    "};",
    "",
  ].join("\n");
}

/** Break a sentence at about 90 characters, for the file's own doc comment. */
function wrap(text: string): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line === "") line = word;
    else if ((line + " " + word).length <= 90) line += " " + word;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

/**
 * index.ts with the new approach registered: the import beside the others, and the
 * name added to `approaches`. The pipeline writes this, not the model: a hand-written
 * index.ts is where a typed field's name drifted from the folder's own.
 */
export function registerApproach(
  indexSource: string,
  options: { id: string; exportName: string },
): string {
  // Idempotent by the file it imports, not by the name it picked: a retry sees the
  // index.ts the attempt before it registered, and registering it twice put two chips
  // with the same id on the page.
  if (indexSource.includes('from "./' + options.id + '"')) return indexSource;
  const importLine =
    "import { approach as " + options.exportName + ' } from "./' + options.id + '";';
  let text = indexSource;
  if (!text.includes(importLine)) {
    const lines = text.split("\n");
    let lastImport = -1;
    lines.forEach((line, index) => {
      if (/^import\b.*;\s*$/.test(line)) lastImport = index;
    });
    if (lastImport < 0) throw new Error("index.ts has no import lines to put the approach beside");
    lines.splice(lastImport + 1, 0, importLine);
    text = lines.join("\n");
  }
  const at = text.indexOf("approaches:");
  if (at < 0) throw new Error("index.ts has no `approaches:` list to add the approach to");
  const open = text.indexOf("[", at);
  if (open < 0) throw new Error("index.ts's `approaches:` is not a list");
  let depth = 0;
  let close = -1;
  for (let index = open; index < text.length; index += 1) {
    const character = text[index];
    if (character === "[") depth += 1;
    else if (character === "]") {
      depth -= 1;
      if (depth === 0) {
        close = index;
        break;
      }
    }
  }
  if (close < 0) throw new Error("index.ts's `approaches:` list never closes");
  const inside = text.slice(open + 1, close);
  const items = inside
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (items.includes(options.exportName)) return text;
  // Appended, never prepended: the folder's own approaches keep their order and the
  // new one comes after them. Prettier lays the list out again once it is written.
  const rebuilt = "[" + [...items, options.exportName].join(", ") + "]";
  return text.slice(0, open) + rebuilt + text.slice(close + 1);
}

/** A short line naming what the seed fixed, for the run's report. */
export function seedSummary(approach: ApproachProposal): string {
  return (
    "seeded " +
    approach.id +
    ": id, label, summary, " +
    String(approach.state.length) +
    " state entries (" +
    approach.state.map((entry) => entry.name + ":" + entry.kind + "/" + entry.view).join(", ") +
    ") and their views"
  );
}
