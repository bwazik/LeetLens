import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NeedsFacts } from "./codec";
import { exampleBlocks, factsFromQuestion, namedArgs, type Question } from "./facts";

const load = (slug: string): Question =>
  JSON.parse(readFileSync(path.join(__dirname, "fixtures", slug + ".json"), "utf8")) as Question;
const AT = "2026-12-05";

function reasonOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof NeedsFacts) return error.reason;
    throw error;
  }
  return "no error";
}

describe("facts from the committed LeetCode answers", () => {
  it("#64 Minimum Path Sum: slug, signature, grid example, expected output", () => {
    const facts = factsFromQuestion(load("minimum-path-sum"), AT);
    expect(facts).toMatchObject({
      number: 64,
      slug: "minimum-path-sum",
      title: "Minimum Path Sum",
      difficulty: "Medium",
      url: "https://leetcode.com/problems/minimum-path-sum/",
      signature: {
        name: "minPathSum",
        params: [{ name: "grid", type: "integer[][]" }],
        returns: "integer",
      },
      source: "leetcode-graphql",
      fetchedAt: AT,
    });
    expect(facts.examples).toEqual([
      {
        args: {
          grid: [
            [1, 3, 1],
            [1, 5, 1],
            [4, 2, 1],
          ],
        },
        expected: 7,
      },
      {
        args: {
          grid: [
            [1, 2, 3],
            [4, 5, 6],
          ],
        },
        expected: 12,
      },
    ]);
    expect(facts.constraints[0]).toBe("m == grid.length");
  });

  it("#239 keeps both parameters in order", () => {
    const facts = factsFromQuestion(load("sliding-window-maximum"), AT);
    expect(facts.signature.params.map((p) => p.name)).toEqual(["nums", "k"]);
    expect(facts.examples[0]).toEqual({
      args: { nums: [1, 3, -1, -3, 5, 3, 6, 7], k: 3 },
      expected: [3, 3, 5, 5, 6, 7],
    });
  });

  it("#394 decodes entities in string outputs", () => {
    const facts = factsFromQuestion(load("decode-string"), AT);
    expect(facts.examples.map((e) => e.expected)).toEqual([
      "aaabcbc",
      "accaccacc",
      "abcabccdcdcdef",
    ]);
  });

  it("reads the paragraph layout (#1) as well as the <pre> layout", () => {
    const facts = factsFromQuestion(load("two-sum"), AT);
    expect(facts.examples).toHaveLength(3);
    expect(facts.examples[0]).toEqual({
      args: { nums: [2, 7, 11, 15], target: 9 },
      expected: [0, 1],
    });
  });

  it.each([
    ["container-with-most-water", 2],
    ["largest-rectangle-in-histogram", 2],
    ["daily-temperatures", 3],
  ])("%s yields %i examples", (slug, count) => {
    expect(factsFromQuestion(load(slug), AT).examples).toHaveLength(count);
  });

  it.each([
    ["min-stack", "design-problem"],
    ["merge-sorted-array", "out-of-v1"],
    ["merge-two-sorted-lists", "out-of-v1"],
    ["path-sum", "out-of-v1"],
  ])("%s stops with needs-facts (%s) and no guess", (slug, reason) => {
    expect(reasonOf(() => factsFromQuestion(load(slug), AT))).toBe(reason);
  });
});

describe("the two sources must agree", () => {
  it("stops when exampleTestcases disagrees with the page's Input line", () => {
    const question = load("minimum-path-sum");
    const bad = { ...question, exampleTestcases: "[[9,9],[9,9]]\n[[1,2,3],[4,5,6]]" };
    expect(reasonOf(() => factsFromQuestion(bad, AT))).toBe("input-disagrees");
  });
  it("stops when there are fewer cases than page examples", () => {
    const question = load("minimum-path-sum");
    const bad = { ...question, exampleTestcases: "[[1,3,1],[1,5,1],[4,2,1]]" };
    expect(reasonOf(() => factsFromQuestion(bad, AT))).toBe("examples-mismatch");
  });
  it("stops on lines that do not split into the parameter count", () => {
    const question = load("sliding-window-maximum");
    const bad = { ...question, exampleTestcases: "[1,3]\n3\n[1]" };
    expect(reasonOf(() => factsFromQuestion(bad, AT))).toBe("testcases-shape");
  });
  it("stops with no content, no metadata or an unknown type", () => {
    const question = load("minimum-path-sum");
    expect(reasonOf(() => factsFromQuestion({ ...question, content: null }, AT))).toBe(
      "no-content",
    );
    expect(reasonOf(() => factsFromQuestion({ ...question, metaData: null }, AT))).toBe(
      "no-metadata",
    );
    const meta = JSON.stringify({
      name: "f",
      params: [{ name: "x", type: "Widget" }],
      return: { type: "integer" },
    });
    expect(reasonOf(() => factsFromQuestion({ ...question, metaData: meta }, AT))).toBe(
      "unknown-type",
    );
  });
  it("takes the page's examples first when exampleTestcases lists extra cases", () => {
    const question = load("minimum-path-sum");
    const extra = { ...question, exampleTestcases: question.exampleTestcases + "\n[[5]]" };
    expect(factsFromQuestion(extra, AT).examples).toHaveLength(2);
  });
});

describe("example parsing helpers", () => {
  it("splits named arguments only at a comma before 'name ='", () => {
    expect(namedArgs("nums = [1,2], k = 3")).toEqual([
      ["nums", "[1,2]"],
      ["k", "3"],
    ]);
    expect(namedArgs('s = "a, b = c"')).toEqual([["s", '"a, b = c"']]);
  });
  it("pairs Input and Output across a <pre> block", () => {
    const html =
      "<pre><strong>Input:</strong> n = 3\n<strong>Output:</strong> 5\n<strong>Explanation:</strong> x</pre>";
    expect(exampleBlocks(html)).toEqual([{ input: "n = 3", output: "5" }]);
  });
  it("refuses a page with unequal Input and Output counts", () => {
    expect(
      reasonOf(() => exampleBlocks("<p>Input: n = 1</p><p>Input: n = 2</p><p>Output: 1</p>")),
    ).toBe("examples-mismatch");
  });
});
