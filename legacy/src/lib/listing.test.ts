import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../demos";
import { initialValues } from "./demo";
import { diffMask, lostMarkers, quote, toFilePayload } from "./listing";

const DEMOS = join(process.cwd(), "src", "demos");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__golden__" ? [] : files(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

/** The text of one TypeScript string literal, back to the string it spells. */
function unquote(literal: string): string {
  let out = "";
  for (let i = 1; i < literal.length - 1; i += 1) {
    if (literal[i] === "\\") {
      i += 1;
      out += literal[i];
    } else {
      out += literal[i];
    }
  }
  return out;
}

interface Block {
  declaration: string;
  entries: string[];
  /** The literal exactly as the file writes it, closing bracket and newline. */
  text: string;
}

/** The `const CSHARP = [...]` literal in a file, as text and as strings. */
function blockOf(source: string): Block | null {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => /^(export )?const CSHARP = \[$/.test(line));
  if (start === -1) return null;
  let end = start + 1;
  while (end < lines.length && lines[end] !== "];") end += 1;
  if (end >= lines.length) return null;
  const entries = lines.slice(start + 1, end).map((line) => {
    expect(line, "every entry is indented two spaces and ends with a comma").toMatch(
      /^ {2}["'].*,$/,
    );
    return unquote(line.slice(2, -1));
  });
  return {
    declaration: lines[start],
    entries,
    text: lines.slice(start, end + 1).join("\n") + "\n",
  };
}

const CASES = PROBLEMS.flatMap((problem) =>
  problem.approaches.map((approach) => {
    const plan = approach.build(initialValues(problem));
    return {
      name: `${problem.id} · ${approach.id}`,
      code: plan.display ? plan.display.code : plan.code,
      declaration: plan.display?.declaration ?? "const CSHARP = [",
    };
  }),
);

describe("the copied listing", () => {
  it("is the shape the demo file declares: declaration, indented entries, close", () => {
    const payload = toFilePayload(["a", "b"], "const CSHARP = [");
    expect(payload).toBe('const CSHARP = [\n  "a",\n  "b",\n];\n');
  });

  for (const item of CASES) {
    it(`${item.name}: reproduces the file's own literal byte for byte`, () => {
      const matches = files(DEMOS)
        .map((path) => ({ path, block: blockOf(readFileSync(path, "utf8")) }))
        .filter((found): found is { path: string; block: Block } => found.block !== null)
        .filter(
          ({ block }) =>
            block.entries.length === item.code.length &&
            block.entries.every((line, index) => line === item.code[index]),
        );

      // Exactly one file in the repo holds this listing, so the comparison is
      // against the file a paste actually goes back into.
      expect(matches.map(({ path }) => path.replace(process.cwd() + "/", ""))).toHaveLength(1);
      expect(matches[0].block.declaration).toBe(item.declaration);
      expect(toFilePayload(item.code, item.declaration)).toBe(matches[0].block.text);
    });
  }

  it("round-trips through the same parser the files read back with", () => {
    for (const item of CASES) {
      const parsed = blockOf(toFilePayload(item.code, item.declaration));
      expect(parsed?.entries).toEqual(item.code);
    }
  });
});

describe("quote", () => {
  it("uses double quotes for an ordinary line", () => {
    expect(quote("int x = 1;")).toBe('"int x = 1;"');
  });

  it("switches to single quotes when the line holds more double quotes", () => {
    expect(quote('map["a"]["b"]')).toBe('\'map["a"]["b"]\'');
  });

  it("escapes the quote it settled on, and keeps a backslash", () => {
    expect(quote('say "hi"')).toBe("'say \"hi\"'");
    // A tie goes to double quotes, which is Prettier's rule too.
    expect(quote("a \"b\" and a 'c'")).toBe('"a \\"b\\" and a \'c\'"');
    expect(quote("don't")).toBe('"don\'t"');
    expect(quote("a\\b")).toBe('"a\\\\b"');
  });
});

describe("diffMask", () => {
  it("flags nothing when the draft is the committed listing", () => {
    expect(diffMask(["a", "b"], ["a", "b"])).toEqual([false, false]);
  });

  it("flags exactly the lines that differ, by position", () => {
    expect(diffMask(["a", "b", "c"], ["a", "B", "c"])).toEqual([false, true, false]);
  });

  it("counts a deleted or added line as a change in place", () => {
    expect(diffMask(["a", "b"], ["a", "b", "c"])).toEqual([false, false]);
    expect(diffMask(["a", "b"], ["a"])).toEqual([false, true]);
  });
});

describe("lostMarkers", () => {
  it("reports the line whose @js marker an edit removed", () => {
    expect(lostMarkers(["x; // @js:4", "y; // @js:5"], ["x;", "y; // @js:5"])).toEqual([0]);
  });

  it("says nothing when markers survive, or when a line had none to lose", () => {
    expect(lostMarkers(["x; // @js:4"], ["x; // @js:4"])).toEqual([]);
    expect(lostMarkers(["public int[] TwoSum("], ["public int[] TwoSum("])).toEqual([]);
    expect(lostMarkers(["x; // @js:4"], ["x; // @js:9"])).toEqual([]);
  });
});
