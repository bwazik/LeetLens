/**
 * The deterministic part: the folder name, the id and the provenance record come
 * from the problem number and title by rule, not from a model.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export interface ScaffoldInput {
  number: number;
  /** The problem's title in our own words, e.g. "Number of 1 Bits". */
  title: string;
  /** Approach ids in the order they will appear. */
  approaches: string[];
  /** The date the gates last passed; set by the caller, ISO yyyy-mm-dd. */
  verified: string;
  /** Set once a model's files have passed the gates. */
  generated?: {
    model: string;
    provider: string;
    promptHash: string;
    attempts: number;
    gates: string;
  };
}

export interface Scaffold {
  id: string;
  folder: string;
  slug: string;
  url: string;
  dir: string;
}

export function slugOf(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length === 0) throw new Error("the title has no letters or digits to name a folder");
  return slug;
}

export function namesFor(number: number, title: string): Omit<Scaffold, "dir"> {
  if (!Number.isInteger(number) || number < 1)
    throw new Error("the problem number must be a positive whole number");
  const slug = slugOf(title);
  const words = slug.split("-");
  const camel = words
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join("");
  return {
    id: slug + "-" + String(number),
    folder: camel + String(number),
    slug,
    url: "https://leetcode.com/problems/" + slug + "/",
  };
}

export function scaffoldProblem(root: string, input: ScaffoldInput): Scaffold {
  const names = namesFor(input.number, input.title);
  if (input.approaches.length === 0) throw new Error("at least one approach is needed");
  const dir = path.join(root, "src", "demos", names.folder);
  if (existsSync(dir)) throw new Error("src/demos/" + names.folder + " already exists");
  mkdirSync(dir, { recursive: true });
  writeProvenance(dir, names, input);
  return { ...names, dir };
}

/** (Re)write the provenance file; used again once the gates have passed. */
export function writeProvenance(
  dir: string,
  names: Omit<Scaffold, "dir">,
  input: ScaffoldInput,
): void {
  const approaches = input.approaches
    .map((id) => "    { id: " + JSON.stringify(id) + ', source: "drafted, reviewed by hand" },')
    .join("\n");
  writeFileSync(
    path.join(dir, "provenance.ts"),
    [
      'import type { Provenance } from "../../lib/provenance";',
      "",
      "/**",
      " * Where this problem's words came from. The statement is linked, not copied; the",
      " * examples in the fields are ours.",
      " */",
      "export const provenance: Provenance = {",
      "  id: " + JSON.stringify(names.id) + ",",
      "  title: " + JSON.stringify(String(input.number) + " · " + input.title) + ",",
      "  statement: {",
      "    url: " + JSON.stringify(names.url) + ",",
      "    fetched: false,",
      "  },",
      '  examples: "written here",',
      "  approaches: [",
      approaches,
      "  ],",
      '  csharp: "mirror of the executed source, checked by hand",',
      "  verified: " + JSON.stringify(input.verified) + ",",
      ...generatedLines(input.generated),
      "};",
      "",
    ].join("\n"),
  );
}

function generatedLines(generated: ScaffoldInput["generated"]): string[] {
  if (!generated) return [];
  return [
    "  generated: {",
    "    model: " + JSON.stringify(generated.model) + ",",
    "    provider: " + JSON.stringify(generated.provider) + ",",
    "    promptHash: " + JSON.stringify(generated.promptHash) + ",",
    "    attempts: " + String(generated.attempts) + ",",
    "    gates: " + JSON.stringify(generated.gates.slice(0, 118)) + ",",
    "  },",
  ];
}
