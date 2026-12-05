/**
 * Problem facts, written by code and never by the model (plan section 4.1).
 *
 * A LeetCode `question` (from GraphQL, or rebuilt from an owner paste) becomes one
 * ProblemFacts: the signature from `metaData`, the example inputs from
 * `exampleTestcases` (one parameter per line), the expected outputs from the
 * "Output:" lines of the content, and the constraints. The two sources for an
 * example's input must agree, or the run stops with `needs-facts`. The statement
 * stays a link: only `url` is kept.
 */
import { splitContent, textOf } from "../generate/leetcode";
import { isKnownType, NeedsFacts, outOfV1Reason, parseValue, type LcType } from "./codec";

export interface Signature {
  name: string;
  params: { name: string; type: LcType }[];
  returns: LcType;
}

export interface ProblemFacts {
  number: number;
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  /** The statement is not copied; this is where it lives. */
  url: string;
  signature: Signature;
  constraints: string[];
  examples: { args: Record<string, unknown>; expected: unknown }[];
  source: "leetcode-graphql" | "manual";
  fetchedAt: string;
}

/** The fields of a GraphQL `question` this module reads. */
export interface Question {
  questionFrontendId: string;
  title: string;
  titleSlug: string;
  difficulty: string;
  metaData: string | null;
  exampleTestcases: string | null;
  content: string | null;
}

interface MetaData {
  name?: string;
  classname?: string;
  systemdesign?: boolean;
  params?: { name: string; type: string }[];
  return?: { type: string };
}

export function urlFor(slug: string): string {
  return "https://leetcode.com/problems/" + slug + "/";
}

/** The signature from `metaData`, or NeedsFacts when it is missing, a design problem, or has a type v1 cannot use. */
export function signatureOf(metaData: string | null): Signature {
  let meta: MetaData;
  try {
    meta = JSON.parse(metaData ?? "") as MetaData;
  } catch {
    throw new NeedsFacts("no-metadata", "LeetCode gave no readable metaData for this problem");
  }
  if (meta.systemdesign === true || meta.classname !== undefined)
    throw new NeedsFacts(
      "design-problem",
      "design problems (an operation list on a class) are out of v1",
    );
  if (!meta.name || !Array.isArray(meta.params) || !meta.return?.type)
    throw new NeedsFacts(
      "no-signature",
      "metaData has no function name, parameters or return type",
    );
  const params = meta.params.map((param) => ({ name: param.name, type: param.type }));
  const returns = meta.return.type;
  for (const type of [...params.map((p) => p.type), returns]) {
    if (!isKnownType(type))
      throw new NeedsFacts("unknown-type", "the codec has no rule for LeetCode type " + type);
    const reason = outOfV1Reason(type);
    if (reason) throw new NeedsFacts("out-of-v1", type + ": " + reason);
  }
  return { name: meta.name, params, returns };
}

/**
 * The Input and Output values of each example, in order. Works on the content HTML of
 * both layouts LeetCode uses: `<pre>` blocks ("Input: ... Output: ...") and one
 * paragraph per label.
 */
export function exampleBlocks(html: string): { input: string; output: string }[] {
  const pieces = html
    .split(/<\/(?:p|pre|li|div|ul|ol)>|<br\s*\/?>/i)
    .map((piece) => textOf(piece))
    .filter((piece) => piece !== "");
  const labelled = pieces.join("\n");
  const parts = labelled.split(
    /\b(Input|Output|Explanation|Example\s+\d+|Constraints|Note|Follow[ -]?up)\s*:/i,
  );
  // parts = [before, label, text, label, text, ...]
  const inputs: string[] = [];
  const outputs: string[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const label = parts[i].toLowerCase();
    const value = (parts[i + 1] ?? "").split("\n")[0].trim();
    if (label === "input") inputs.push(value);
    else if (label === "output") outputs.push(value);
  }
  if (inputs.length !== outputs.length)
    throw new NeedsFacts(
      "examples-mismatch",
      "the page shows " +
        String(inputs.length) +
        " Input lines but " +
        String(outputs.length) +
        " Output lines",
    );
  return inputs.map((input, index) => ({ input, output: outputs[index] }));
}

/** "nums = [1,2], k = 3" into [["nums", "[1,2]"], ["k", "3"]]. Splits only at a top-level comma (outside quotes and brackets) before "name =". */
export function namedArgs(line: string): [string, string][] {
  const cuts: number[] = [];
  let depth = 0;
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === "\\") i += 1;
      else if (ch === '"') quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === "[" || ch === "{") depth += 1;
    else if (ch === "]" || ch === "}") depth -= 1;
    else if (ch === "," && depth === 0 && /^\s*[A-Za-z_]\w*\s*=/.test(line.slice(i + 1)))
      cuts.push(i);
  }
  const pieces: string[] = [];
  let from = 0;
  for (const cut of cuts) {
    pieces.push(line.slice(from, cut));
    from = cut + 1;
  }
  pieces.push(line.slice(from));
  return pieces.map((piece) => {
    const at = piece.indexOf("=");
    if (at < 0)
      throw new NeedsFacts(
        "bad-input-line",
        "no name = value in " + JSON.stringify(piece.slice(0, 60)),
      );
    return [piece.slice(0, at).trim(), piece.slice(at + 1).trim()] as [string, string];
  });
}

function readArgs(signature: Signature, pairs: [string, string][]): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const param of signature.params) {
    const found = pairs.find(([name]) => name === param.name);
    if (!found)
      throw new NeedsFacts(
        "bad-input-line",
        "the example has no value for parameter " + param.name,
      );
    args[param.name] = parseValue(param.type, found[1]);
  }
  return args;
}

/** Equal as JSON, so [1, 2] and [1,2] agree. */
function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The examples of a question: inputs from `exampleTestcases`, checked against the page's Input lines. */
export function examplesOf(question: Question, signature: Signature): ProblemFacts["examples"] {
  const blocks = exampleBlocks(question.content ?? "");
  if (blocks.length === 0)
    throw new NeedsFacts("no-examples", "the page shows no Input and Output examples");
  const lines = (question.exampleTestcases ?? "").split("\n").filter((line) => line !== "");
  const width = signature.params.length;
  if (width === 0 || lines.length % width !== 0)
    throw new NeedsFacts(
      "testcases-shape",
      String(lines.length) +
        " exampleTestcases lines do not split into " +
        String(width) +
        " parameters",
    );
  const testcases = lines.length / width;
  if (testcases < blocks.length)
    throw new NeedsFacts(
      "examples-mismatch",
      "exampleTestcases has " +
        String(testcases) +
        " cases but the page shows " +
        String(blocks.length) +
        " examples",
    );
  // exampleTestcases may list extra cases after the page's examples; the page's come first.
  return blocks.map((block, index) => {
    const fromCases = Object.fromEntries(
      signature.params.map((param, at) => [
        param.name,
        parseValue(param.type, lines[index * width + at]),
      ]),
    );
    const fromPage = readArgs(signature, namedArgs(block.input));
    if (!same(fromCases, fromPage))
      throw new NeedsFacts(
        "input-disagrees",
        "example " +
          String(index + 1) +
          ": exampleTestcases says " +
          JSON.stringify(fromCases).slice(0, 120) +
          " but the page says " +
          JSON.stringify(fromPage).slice(0, 120),
      );
    return { args: fromCases, expected: parseValue(signature.returns, block.output) };
  });
}

function difficultyOf(value: string): ProblemFacts["difficulty"] {
  if (value === "Easy" || value === "Medium" || value === "Hard") return value;
  throw new NeedsFacts("no-difficulty", "unknown difficulty " + JSON.stringify(value));
}

/** One GraphQL question to its facts, or NeedsFacts. Pure: no network, no clock but `fetchedAt`. */
export function factsFromQuestion(question: Question, fetchedAt: string): ProblemFacts {
  if (!question.content)
    throw new NeedsFacts("no-content", "LeetCode returned no content (a paid-only problem?)");
  const signature = signatureOf(question.metaData);
  return {
    number: Number(question.questionFrontendId),
    slug: question.titleSlug,
    title: question.title,
    difficulty: difficultyOf(question.difficulty),
    url: urlFor(question.titleSlug),
    signature,
    constraints: splitContent(question.content).constraints,
    examples: examplesOf(question, signature),
    source: "leetcode-graphql",
    fetchedAt,
  };
}
